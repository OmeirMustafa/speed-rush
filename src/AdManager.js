export class AdManager {
  static showRewardedAd(uiCallback) {
    return new Promise((resolve, reject) => {
      // In a production Capacitor app, you would call:
      // AdMob.showRewardVideoAd().then(...)
      
      // MOCK AD IMPLEMENTATION
      uiCallback('mock-ad'); // Show the mock ad screen
      
      let timeLeft = 3;
      const counterEl = document.getElementById('mock-ad-counter');
      counterEl.textContent = timeLeft;

      const interval = setInterval(() => {
        timeLeft--;
        counterEl.textContent = timeLeft;
        if (timeLeft <= 0) {
          clearInterval(interval);
          resolve(true); // Ad watched successfully
        }
      }, 1000);
    });
  }
}
