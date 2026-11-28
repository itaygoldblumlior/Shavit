// The website is a hero page only; the full app ships inside the iPhone app (vite --mode native).
if (import.meta.env.MODE === 'native') import('./helper.js');
else import('./landing.js');
