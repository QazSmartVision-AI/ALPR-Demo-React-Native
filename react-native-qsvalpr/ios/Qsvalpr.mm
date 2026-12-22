#import "Qsvalpr.h"

#if __has_include(<Qsvalpr/Qsvalpr-Swift.h>)
#import <Qsvalpr/Qsvalpr-Swift.h>
#else
#import "Qsvalpr-Swift.h"
#endif

// The TurboModule. Each method forwards to the Swift QsvalprBackend, which runs the ALPR SDK on its own queue and
// calls the resolve or reject block when it is done.
@implementation Qsvalpr {
  QsvalprBackend *_backend;
}

- (instancetype)init {
  if (self = [super init]) {
    _backend = [QsvalprBackend new];
  }
  return self;
}

// Wraps RN's resolve and reject so the Swift backend stays independent of React Native.
static void (^resolver(RCTPromiseResolveBlock resolve))(id) {
  return ^(id value) { resolve(value); };
}

static void (^rejecter(RCTPromiseRejectBlock reject))(NSString *, NSString *) {
  return ^(NSString *code, NSString *message) { reject(code, message, nil); };
}

- (void)create:(NSString *)license threads:(double)threads
       resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject {
  [_backend createWithLicense:license threads:(NSInteger)threads resolve:resolver(resolve) reject:rejecter(reject)];
}

- (void)close:(double)handle resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject {
  [_backend closeWithHandle:(NSInteger)handle resolve:resolver(resolve) reject:rejecter(reject)];
}

- (void)recognizePhoto:(double)handle path:(NSString *)path settings:(NSDictionary *)settings
               resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject {
  [_backend recognizePhotoWithHandle:(NSInteger)handle path:path settings:settings
                             resolve:resolver(resolve) reject:rejecter(reject)];
}

- (std::shared_ptr<facebook::react::TurboModule>)getTurboModule:
    (const facebook::react::ObjCTurboModule::InitParams &)params {
  return std::make_shared<facebook::react::NativeQsvalprSpecJSI>(params);
}

+ (NSString *)moduleName {
  return @"Qsvalpr";
}

@end
