package expo.modules.aaofflinespeech;

import java.util.HashSet;
import java.util.Set;
import java.util.regex.Pattern;

/** Main-looper only. Cancellation survives any duplicate or late queued start for this module. */
final class CancelledAttemptGuard {
  private static final Pattern ID = Pattern.compile("[A-Za-z0-9_-]{1,64}");
  private final int capacity;
  private final Set<String> cancelled = new HashSet<>();
  private boolean overflow;

  CancelledAttemptGuard(int capacity) {
    if (capacity <= 0) throw new IllegalArgumentException("capacity must be positive");
    this.capacity = capacity;
  }

  void recordCancel(String id) {
    if (overflow || !valid(id) || cancelled.contains(id)) return;
    // There is no safe eviction: an evicted start could still be queued.
    if (cancelled.size() >= capacity) {
      overflow = true;
    } else {
      cancelled.add(id);
    }
  }

  boolean permitsStart(String id) {
    return !overflow && valid(id) && !cancelled.contains(id);
  }

  private static boolean valid(String id) {
    return id != null && ID.matcher(id).matches();
  }
}
