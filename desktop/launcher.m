// A tiny first-launch shim. The Electron backend is embedded as a nested app
// so a grab-bag copy of the Electron runtime (which is adhoc signed) never has
// to be started through LaunchServices itself. The shim starts the backend
// directly with NSTask and exits; the backend outlives it.
#import <Cocoa/Cocoa.h>

static NSString *logDirectory(void) {
  return [NSHomeDirectory() stringByAppendingPathComponent:@"Library/Logs/Haidan"];
}

static void logLine(NSString *message) {
  NSFileManager *fm = [NSFileManager defaultManager];
  [fm createDirectoryAtPath:logDirectory() withIntermediateDirectories:YES attributes:nil error:nil];
  NSString *path = [logDirectory() stringByAppendingPathComponent:@"launcher.log"];
  NSString *line = [NSString stringWithFormat:@"%@ %@\n", [NSDate date], message];
  if ([fm fileExistsAtPath:path]) {
    NSFileHandle *handle = [NSFileHandle fileHandleForWritingAtPath:path];
    [handle seekToEndOfFile];
    [handle writeData:[line dataUsingEncoding:NSUTF8StringEncoding]];
    [handle closeFile];
  } else {
    [line writeToFile:path atomically:YES encoding:NSUTF8StringEncoding error:nil];
  }
}

int main(int argc, const char *argv[]) {
  @autoreleasepool {
    NSFileManager *fm = [NSFileManager defaultManager];
    NSString *bundlePath = [[NSBundle mainBundle] bundlePath];
    NSString *embedded = [bundlePath stringByAppendingPathComponent:@"Contents/Resources/backend/Haidan.app/Contents/MacOS/Haidan"];
    NSString *target = embedded;
    if (![fm isExecutableFileAtPath:target]) {
      NSString *sibling = [[bundlePath stringByDeletingLastPathComponent] stringByAppendingPathComponent:@"Haidan-backend.app/Contents/MacOS/Haidan"];
      if ([fm isExecutableFileAtPath:sibling]) target = sibling;
    }
    if (![fm isExecutableFileAtPath:target]) {
      logLine([NSString stringWithFormat:@"backend missing: %@", target]);
      return 2;
    }

    [fm createDirectoryAtPath:logDirectory() withIntermediateDirectories:YES attributes:nil error:nil];
    NSString *backendLogPath = [logDirectory() stringByAppendingPathComponent:@"backend.log"];
    if (![fm fileExistsAtPath:backendLogPath]) {
      [fm createFileAtPath:backendLogPath contents:[NSData data] attributes:nil];
    }
    NSFileHandle *backendLog = [NSFileHandle fileHandleForWritingAtPath:backendLogPath];
    if (backendLog) {
      [backendLog seekToEndOfFile];
    }

    NSTask *task = [[NSTask alloc] init];
    task.executableURL = [NSURL fileURLWithPath:target];
    task.currentDirectoryURL = [NSURL fileURLWithPath:[target stringByDeletingLastPathComponent]];
    NSMutableDictionary *env = [[[NSProcessInfo processInfo] environment] mutableCopy];
    [env removeObjectForKey:@"ELECTRON_RUN_AS_NODE"];
    env[@"HAIDAN_LAUNCHED_BY"] = @"launcher";
    task.environment = env;
    task.standardInput = [NSFileHandle fileHandleWithNullDevice];
    if (backendLog) {
      task.standardOutput = backendLog;
      task.standardError = backendLog;
    }

    NSError *error = nil;
    if (![task launchAndReturnError:&error]) {
      logLine([NSString stringWithFormat:@"launch failed: %@", error]);
      return 1;
    }
    logLine([NSString stringWithFormat:@"started backend pid %d", task.processIdentifier]);
    // Let the backend create its single-instance lock and show its window
    // before this shim exits; the child is deliberately not waited for.
    [NSThread sleepForTimeInterval:0.7];
    if (backendLog) [backendLog closeFile];
  }
  return 0;
}
