#import "QsvalprCameraView.h"

#if __has_include(<Qsvalpr/Qsvalpr-Swift.h>)
#import <Qsvalpr/Qsvalpr-Swift.h>
#else
#import "Qsvalpr-Swift.h"
#endif

@implementation QsvalprCameraView {
  QsvalprCameraController *_controller;
}

- (instancetype)initWithFrame:(CGRect)frame {
  if (self = [super initWithFrame:frame]) {
    self.backgroundColor = UIColor.blackColor;
    _controller = [[QsvalprCameraController alloc] init];
    [_controller attachToView:self];
    __weak QsvalprCameraView *weakSelf = self;
    _controller.onResult = ^(NSDictionary *result) {
      QsvalprCameraView *view = weakSelf;
      if (view.onResult) view.onResult(result);
    };
    _controller.onError = ^(NSDictionary *error) {
      QsvalprCameraView *view = weakSelf;
      if (view.onError) view.onError(error);
    };
  }
  return self;
}

- (void)layoutSubviews {
  [super layoutSubviews];
  [_controller layoutWithBounds:self.bounds];
}

- (void)didMoveToWindow {
  [super didMoveToWindow];
  [self updateRunning];
}

- (void)setHandle:(NSInteger)handle {
  _handle = handle;
  [self updateRunning];
}

- (void)setActive:(BOOL)active {
  _active = active;
  [self updateRunning];
}

- (void)setSettings:(NSDictionary *)settings {
  _settings = [settings copy];
  [self updateRunning];
}

// The camera runs only while the view is active, has an engine, and is on screen.
- (void)updateRunning {
  BOOL running = self.active && self.handle != 0 && self.window != nil;
  [_controller setRunning:running handle:self.handle settings:self.settings];
}

@end
