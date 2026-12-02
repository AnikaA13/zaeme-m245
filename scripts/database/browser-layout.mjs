/* global document, innerWidth -- Browserlayout in Playwright. */
import assert from 'node:assert/strict';
export async function layout(p) {
  for (const width of [320, 375, 390, 430, 1280, 1440]) {
    await p.setViewportSize({ width, height: 844 });
    for (const size of ['100%', '200%']) {
      const fits = await p.evaluate((size) => {
        document.documentElement.style.fontSize = size;
        const controls = [
          ...document.querySelectorAll('a,button,input,select,summary'),
        ];
        const small = controls.flatMap((el) => {
          const target = el.matches('input[type=checkbox]')
            ? (el.closest('label') ?? el)
            : el;
          const { width, height } = target.getBoundingClientRect();
          return width && height && (width < 44 || height < 44)
            ? [
                target.tagName +
                  '.' +
                  target.className +
                  ' (' +
                  Math.round(width) +
                  ' × ' +
                  Math.round(height) +
                  ')',
              ]
            : [];
        });
        return [
          ...small,
          ...(document.documentElement.scrollWidth > innerWidth
            ? [
                'Überbreite',
                ...[...document.querySelectorAll('body *')]
                  .filter(
                    (el) => el.getBoundingClientRect().right > innerWidth + 0.5,
                  )
                  .map((el) => 'Überbreite ' + el.tagName + '.' + el.className)
                  .slice(0, 8),
              ]
            : []),
        ];
      }, size);
      if (fits.length) console.log('Layout', width, size, fits);
      assert.equal(fits.length, 0, 'Bedienfläche oder horizontales Scrollen');
    }
  }
  await p.evaluate(() => {
    document.documentElement.style.fontSize = '100%';
  });
  await p.setViewportSize({ width: 390, height: 844 });
}
