#import "AppDelegate.h"

#import <ReactAppDependencyProvider/RCTAppDependencyProvider.h>
#import <React/RCTBundleURLProvider.h>
#import <React/RCTLinkingManager.h>
#import <React/RCTRootView.h>

#import <FirebaseCore/FirebaseCore.h>
#import <FirebaseMessaging/FirebaseMessaging.h>

#import <UserNotifications/UserNotifications.h>
#import <RNBootSplash/RNBootSplash.h>

// React Native App Auth
#import "RNAppAuthAuthorizationFlowManager.h"

@interface AppDelegate () <
  UNUserNotificationCenterDelegate,
  FIRMessagingDelegate,
  RNAppAuthAuthorizationFlowManager
>

@end

@implementation AppDelegate

// =========================================================
// APP LAUNCH
// =========================================================

- (BOOL)application:(UIApplication *)application
    didFinishLaunchingWithOptions:(NSDictionary *)launchOptions
{
  // Firebase
  if (![FIRApp defaultApp]) {
    [FIRApp configure];
  }

  // Notification delegates
  [UNUserNotificationCenter currentNotificationCenter].delegate = self;
  [FIRMessaging messaging].delegate = self;

  // Register for remote notifications
  [application registerForRemoteNotifications];

  // React Native
  self.moduleName = @"IntegratedApp";
  self.dependencyProvider = [RCTAppDependencyProvider new];
  self.initialProps = @{};

  return [super application:application
      didFinishLaunchingWithOptions:launchOptions];
}

// =========================================================
// BOOT SPLASH
// =========================================================

- (void)customizeRootView:(RCTRootView *)rootView
{
  [super customizeRootView:rootView];

  [RNBootSplash initWithStoryboard:@"BootSplash"
                          rootView:rootView];
}

// =========================================================
// MICROSOFT SSO CALLBACK
// =========================================================

- (BOOL)application:(UIApplication *)app
            openURL:(NSURL *)url
            options:(NSDictionary<UIApplicationOpenURLOptionsKey, id> *)options
{
  NSLog(@"🔗 OAuth callback received");
  NSLog(@"🔗 Original URL: %@", url.absoluteString);
  NSLog(@"🔗 URL scheme: %@", url.scheme ?: @"nil");
  NSLog(@"🔗 URL host: %@", url.host ?: @"nil");
  NSLog(@"🔍 AppAuth delegate nil? %@",
        self.authorizationFlowManagerDelegate == nil ? @"YES" : @"NO");

  // Azure can return:
  // scheme://host/?code=...
  //
  // Normalize it to:
  // scheme://host?code=...
  //
  // AppAuth may otherwise reject the callback because of path mismatch.

  NSURL *normalizedURL = url;

  NSURLComponents *components =
      [NSURLComponents componentsWithURL:url
                  resolvingAgainstBaseURL:NO];

  if (components != nil && [components.path isEqualToString:@"/"]) {

    components.path = @"";

    NSURL *candidateURL = components.URL;

    if (candidateURL != nil) {
      normalizedURL = candidateURL;
    }

    NSLog(@"🔧 Normalized OAuth URL: %@", normalizedURL.absoluteString);
  }

  // Forward callback to React Native App Auth
  if (self.authorizationFlowManagerDelegate != nil) {

    NSLog(@"🔍 AppAuth delegate exists");

    BOOL handled =
        [self.authorizationFlowManagerDelegate
            resumeExternalUserAgentFlowWithURL:normalizedURL];

    NSLog(@"🔍 AppAuth handled callback: %@",
          handled ? @"YES" : @"NO");

    if (handled) {
      NSLog(@"✅ OAuth callback handled by AppAuth");
      return YES;
    }

  } else {

    NSLog(@"❌ AppAuth delegate is nil");
  }

  // Fallback to React Native Linking
  NSLog(@"⚠️ Forwarding URL to React Native Linking");

  return [RCTLinkingManager application:app
                                 openURL:url
                                 options:options];
}

// =========================================================
// APNS TOKEN
// =========================================================

- (void)application:(UIApplication *)application
    didRegisterForRemoteNotificationsWithDeviceToken:(NSData *)deviceToken
{
  NSLog(@"✅ APNS Token received");

  [FIRMessaging messaging].APNSToken = deviceToken;

  NSLog(@"✅ APNS Token forwarded to Firebase");
}

- (void)application:(UIApplication *)application
    didFailToRegisterForRemoteNotificationsWithError:(NSError *)error
{
  NSLog(@"❌ Failed to register for remote notifications: %@",
        error);
}

// =========================================================
// FCM TOKEN
// =========================================================

- (void)messaging:(FIRMessaging *)messaging
    didReceiveRegistrationToken:(NSString *)fcmToken
{
  NSLog(@"✅ FCM Token refreshed: %@",
        fcmToken ?: @"nil");
}

// =========================================================
// FOREGROUND NOTIFICATION
// =========================================================

- (void)userNotificationCenter:(UNUserNotificationCenter *)center
       willPresentNotification:(UNNotification *)notification
         withCompletionHandler:
             (void (^)(UNNotificationPresentationOptions options))completionHandler
{
  NSLog(@"📩 willPresent called");

  if (@available(iOS 14.0, *)) {
    completionHandler(
      UNNotificationPresentationOptionBanner |
      UNNotificationPresentationOptionSound |
      UNNotificationPresentationOptionList
    );
  } else {
    completionHandler(
                      UNNotificationPresentationOptionList | UNNotificationPresentationOptionBanner |
      UNNotificationPresentationOptionSound
    );
  }
}

// =========================================================
// NOTIFICATION TAP
// =========================================================

- (void)userNotificationCenter:(UNUserNotificationCenter *)center
    didReceiveNotificationResponse:(UNNotificationResponse *)response
             withCompletionHandler:(void (^)(void))completionHandler
{
  NSLog(@"📩 Notification tapped");

  NSDictionary *userInfo =
      response.notification.request.content.userInfo;

  NSLog(@"📦 Notification payload: %@", userInfo);

  completionHandler();
}

// =========================================================
// REACT NATIVE BUNDLE
// =========================================================

- (NSURL *)sourceURLForBridge:(RCTBridge *)bridge
{
  return [self bundleURL];
}

- (NSURL *)bundleURL
{
#if DEBUG

  NSURL *bundleURL =
      [[RCTBundleURLProvider sharedSettings]
          jsBundleURLForBundleRoot:@"index"];

  if (bundleURL != nil) {
    return bundleURL;
  }

  return [[NSBundle mainBundle]
      URLForResource:@"main"
      withExtension:@"jsbundle"];

#else

  return [[NSBundle mainBundle]
      URLForResource:@"main"
      withExtension:@"jsbundle"];

#endif
}

@synthesize authorizationFlowManagerDelegate;

@end
