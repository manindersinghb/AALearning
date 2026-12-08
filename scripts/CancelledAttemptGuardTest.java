package expo.modules.aaofflinespeech;

/** Standalone offline JVM check. Compiling this does not compile the Android module. */
public final class CancelledAttemptGuardTest {
  public static void main(String[] args) {
    CancelledAttemptGuard guard = new CancelledAttemptGuard(2);
    check(guard.permitsStart("qa-1"), "fresh ID starts");
    guard.recordCancel("qa-1");
    guard.recordCancel("qa-1");
    check(!guard.permitsStart("qa-1") && !guard.permitsStart("qa-1"), "queued starts and replays remain blocked");
    check(guard.permitsStart("qa-2") && guard.permitsStart("QA-1"), "unrelated IDs still start");

    for (String invalid : new String[] {null, "", "qa 2", "qa-3\n", "é", new String(new char[65]).replace('\0', 'a')}) {
      guard.recordCancel(invalid);
      check(!guard.permitsStart(invalid), "invalid ID must not start");
    }
    guard.recordCancel("qa-2");
    check(!guard.permitsStart("qa-2"), "second exact cancellation is stored");
    guard.recordCancel("qa-2");
    check(guard.permitsStart("qa-3"), "duplicates and invalid cancels did not consume capacity");
    guard.recordCancel("qa-3");
    check(!guard.permitsStart("qa-1") && !guard.permitsStart("qa-3") && !guard.permitsStart("fresh"), "overflow permanently fails closed, with no eviction");
    check(new CancelledAttemptGuard(2).permitsStart("fresh"), "separate module lifetime starts empty");
    System.out.println("CancelledAttemptGuard offline JVM checks passed");
  }

  private static void check(boolean value, String message) {
    if (!value) throw new AssertionError(message);
  }
}
