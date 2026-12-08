package expo.modules.aaofflinespeech

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.speech.RecognitionListener
import android.speech.RecognitionSupport
import android.speech.RecognitionSupportCallback
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.view.ViewTreeObserver
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleOwner
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.util.Locale
import java.util.concurrent.atomic.AtomicBoolean

private const val PILOT_ENABLED = false
private val RELEASE_UNCERTAIN = AtomicBoolean(false)
private const val LANGUAGE = "en-US"
private const val EXPECTED_ANSWER = "red"
private const val FALLBACK = "use-taps"
private const val DEADLINE_MS = 4_500L
private const val FOCUS_CHECK_MS = 80L
private const val CANCELLED_ID_CAPACITY = 256

class AaOfflineSpeechModule : Module() {
  private val main = Handler(Looper.getMainLooper())
  private val cancelled = CancelledAttemptGuard(CANCELLED_ID_CAPACITY) // main looper only
  private var active: Attempt? = null // main looper only
  @Volatile private var destroyed = false

  private class Attempt(
    val id: String,
    val activity: Activity,
    val promise: Promise,
    val deadline: Long
  ) {
    var recognizer: SpeechRecognizer? = null
    var watchdog: Runnable? = null
    var focusObserver: ViewTreeObserver? = null
    var focusListener: ViewTreeObserver.OnWindowFocusChangeListener? = null
    var listening = false
  }

  override fun definition() = ModuleDefinition {
    Name("AaOfflineSpeech")
    AsyncFunction("start") { id: String, promise: Promise ->
      val deadline = SystemClock.elapsedRealtime() + DEADLINE_MS
      onMain { start(id, promise, deadline) }
    }
    AsyncFunction("cancel") { id: String, promise: Promise ->
      onMain {
        if (PILOT_ENABLED) cancelled.recordCancel(id)
        active?.takeIf { it.id == id }?.let { finish(it, FALLBACK) }
        promise.resolve(null)
      }
    }
    OnActivityEntersBackground { onMain { cancelActive() } }
    OnActivityDestroys { onMain { cancelActive() } }
    OnDestroy {
      destroyed = true
      onMain { cancelActive() }
    }
  }

  private fun onMain(block: () -> Unit) {
    if (Looper.myLooper() == main.looper) block() else main.post { block() }
  }

  private fun cancelActive() {
    active?.let { finish(it, FALLBACK) }
  }

  private fun eligible(activity: Activity): Boolean {
    val lifecycle = (activity as? LifecycleOwner)?.lifecycle ?: return false
    return !destroyed && appContext.currentActivity === activity &&
      lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED) &&
      !activity.isFinishing && !activity.isDestroyed && activity.hasWindowFocus() &&
      activity.checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED
  }

  private fun valid(attempt: Attempt): Boolean = active === attempt &&
    SystemClock.elapsedRealtime() < attempt.deadline && eligible(attempt.activity)

  private fun start(id: String, promise: Promise, deadline: Long) {
    if (!PILOT_ENABLED || RELEASE_UNCERTAIN.get() || destroyed || Build.VERSION.SDK_INT < 33 ||
      active != null || !cancelled.permitsStart(id) ||
      SystemClock.elapsedRealtime() >= deadline) {
      promise.resolve(FALLBACK)
      return
    }
    val activity = appContext.currentActivity
    if (activity == null || !eligible(activity)) {
      promise.resolve(FALLBACK)
      return
    }
    val attempt = Attempt(id, activity, promise, deadline)
    active = attempt
    try {
      if (!SpeechRecognizer.isOnDeviceRecognitionAvailable(activity)) {
        finish(attempt, FALLBACK)
        return
      }
      val recognizer = SpeechRecognizer.createOnDeviceSpeechRecognizer(activity)
      attempt.recognizer = recognizer
      val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
        putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
        putExtra(RecognizerIntent.EXTRA_LANGUAGE, LANGUAGE)
        putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
        putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, false)
        putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true)
      }
      recognizer.setRecognitionListener(listener(attempt))
      attempt.focusObserver = activity.window.decorView.viewTreeObserver
      attempt.focusListener = ViewTreeObserver.OnWindowFocusChangeListener { focused ->
        if (!focused) finish(attempt, FALLBACK)
      }.also { attempt.focusObserver?.addOnWindowFocusChangeListener(it) }
      if (!valid(attempt)) {
        finish(attempt, FALLBACK)
        return
      }
      attempt.watchdog = object : Runnable {
        override fun run() {
          if (!valid(attempt)) finish(attempt, FALLBACK)
          else main.postDelayed(this, minOf(FOCUS_CHECK_MS, attempt.deadline - SystemClock.elapsedRealtime()).coerceAtLeast(0L))
        }
      }.also { main.post(it) }
      recognizer.checkRecognitionSupport(intent, activity.mainExecutor, object : RecognitionSupportCallback {
        override fun onSupportResult(support: RecognitionSupport) {
          if (active !== attempt || attempt.listening) return
          // Permit only an installed en-US model for this exact request, with no cloud route.
          if (!valid(attempt) || support.onlineLanguages.isNotEmpty() ||
            support.installedOnDeviceLanguages.none { Locale.forLanguageTag(it).toLanguageTag() == LANGUAGE }) {
            finish(attempt, FALLBACK)
            return
          }
          try {
            attempt.listening = true
            recognizer.startListening(intent)
          } catch (_: RuntimeException) {
            finish(attempt, FALLBACK)
          }
        }
        override fun onError(error: Int) {
          finish(attempt, FALLBACK)
        }
      })
    } catch (_: RuntimeException) {
      finish(attempt, FALLBACK)
    }
  }

  private fun listener(attempt: Attempt) = object : RecognitionListener {
    override fun onReadyForSpeech(params: Bundle?) = Unit
    override fun onBeginningOfSpeech() = Unit
    override fun onRmsChanged(rmsdB: Float) = Unit
    override fun onBufferReceived(buffer: ByteArray?) = Unit
    override fun onEndOfSpeech() = Unit
    override fun onPartialResults(partialResults: Bundle?) = Unit
    override fun onEvent(eventType: Int, params: Bundle?) = Unit

    override fun onResults(results: Bundle?) {
      // The top final hypothesis is inspected here only; never store or forward it.
      val matched = try {
        attempt.listening && valid(attempt) &&
          results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull()
            ?.trim()?.trimEnd('.', '!', '?')?.equals(EXPECTED_ANSWER, ignoreCase = true) == true
      } catch (_: RuntimeException) {
        false
      }
      finish(attempt, if (matched) "matched" else FALLBACK)
    }

    override fun onError(error: Int) {
      finish(attempt, FALLBACK)
    }
  }

  private fun finish(attempt: Attempt, result: String) {
    if (active !== attempt) return
    active = null // Guard against late/reentrant callbacks before touching the service.
    attempt.watchdog?.let { main.removeCallbacks(it) }
    attempt.watchdog = null
    try {
      attempt.focusListener?.let { listener ->
        attempt.focusObserver?.takeIf { it.isAlive }?.removeOnWindowFocusChangeListener(listener)
      }
    } catch (_: RuntimeException) {
      // A stale window observer must not prevent releasing the recognizer.
    }
    attempt.focusObserver = null
    attempt.focusListener = null
    val recognizer = attempt.recognizer
    attempt.recognizer = null
    var released = true
    try {
      recognizer?.cancel()
    } catch (_: RuntimeException) {
      released = false
    } finally {
      try {
        recognizer?.destroy()
      } catch (_: RuntimeException) {
        released = false
      }
    }
    if (!released) RELEASE_UNCERTAIN.set(true)
    attempt.promise.resolve(if (released) result else FALLBACK)
  }
}
