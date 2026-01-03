let recaptchaPromise = null;

function loadRecaptchaScript() {
  if (window.grecaptcha) {
    return Promise.resolve(window.grecaptcha);
  }

  if (!recaptchaPromise) {
    recaptchaPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://www.google.com/recaptcha/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      script.onload = () => {
        if (window.grecaptcha) {
          resolve(window.grecaptcha);
          return;
        }

        let attempts = 0;
        const maxAttempts = 40;
        const interval = setInterval(() => {
          if (window.grecaptcha) {
            clearInterval(interval);
            resolve(window.grecaptcha);
          } else if (attempts >= maxAttempts) {
            clearInterval(interval);
            reject(new Error('reCAPTCHA failed to initialise'));
          }
          attempts += 1;
        }, 50);
      };
      script.onerror = () => reject(new Error('Failed to load reCAPTCHA script'));
      document.head.appendChild(script);
    });
  }

  return recaptchaPromise;
}

export async function renderRecaptcha(containerId, siteKey, options = {}) {
  const grecaptcha = await loadRecaptchaScript();

  return new Promise((resolve, reject) => {
    try {
      grecaptcha.ready(() => {
        try {
          const widgetId = grecaptcha.render(containerId, {
            sitekey: siteKey,
            size: options.size || 'normal',
            theme: options.theme || 'light'
          });
          resolve(widgetId);
        } catch (error) {
          reject(error);
        }
      });
    } catch (error) {
      reject(error);
    }
  });
}

export function getRecaptchaResponse(widgetId) {
  if (!window.grecaptcha) {
    return '';
  }
  return window.grecaptcha.getResponse(widgetId);
}

export function resetRecaptcha(widgetId) {
  if (window.grecaptcha) {
    window.grecaptcha.reset(widgetId);
  }
}
