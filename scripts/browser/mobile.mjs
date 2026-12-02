import { openBrowserSessions } from './sessions.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdir } from 'node:fs/promises';
import { apiFixture } from '../database/api-fixture.mjs';
import { operationId } from '../database/fixtures.mjs';

test('Mobile Haushaltsabläufe mit zwei angemeldeten Mitgliedern', async (t) => {
  const fixture = apiFixture(t);
  const [mia, elisa] = await Promise.all(
    ['Mia', 'Elisa'].map(fixture.profiled),
  );
  const rpc = async (u, name, args) =>
    fixture.success(await fixture.rpc(u, name, { op: operationId(), ...args }));
  await rpc(mia, 'create_household', { name: 'WG Lindenhof' });
  const a = await fixture.context(mia);
  const invite = await fixture.makeInvite(mia, a);
  await rpc(elisa, 'join_household', { token: invite.token });
  const b = await fixture.context(elisa);
  const day = (n) =>
    new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Zurich' }).format(
      Date.now() + n * 86400000,
    );
  const products = [
    ['Naturjoghurt', '2', 'Stück', 'Milchprodukte', 'Kühlschrank', 0],
    ['Cherrytomaten', '1', 'Packung', 'Früchte/Gemüse', 'Kühlschrank', 1],
    ['Vollmilch', '2', 'Liter', 'Milchprodukte', 'Kühlschrank', 2],
    ['Sauerteigbrot', '1', 'Stück', 'Brot/Backwaren', 'Gefrierfach', 12],
    ['Haferflocken', '1', 'Packung', 'Trockenwaren', 'Vorratsschrank', null],
  ];
  const ids = [];
  for (const [name, quantity, unit, category, location, offset] of products) {
    const fields = {
      name,
      quantity,
      unit,
      category,
      location,
      expiry_date: offset === null ? null : day(offset),
      date_type: offset === null ? null : 'unbekannt',
      description:
        name === 'Naturjoghurt' ? 'Nature, ohne Zuckerzusatz.' : null,
    };
    ids.push((await rpc(mia, 'create_item', { ...a, fields, ack: false })).id);
  }
  await rpc(elisa, 'set_reservation', { ...b, id: ids[1], v: 1, desired: '1' });
  const past = await fixture.rpc(mia, 'create_item', {
    ...a,
    op: operationId(),
    fields: { name: 'Gestern', expiry_date: day(-1), date_type: 'unbekannt' },
    ack: false,
  });
  assert.equal(past.code, 'INVALID');
  for (const [i, [name, quantity, unit]] of [
    ['Äpfel', '1', 'kg'],
    ['Haferdrink', '2', 'Liter'],
    ['Penne', '1', 'Packung'],
    ['Zitronen', '3', 'Stück'],
    ['Tomatenpüree', '1', 'Packung'],
  ].entries()) {
    const item = await rpc(i % 2 ? mia : elisa, 'create_shopping', {
      ...(i % 2 ? a : b),
      fields: { name, quantity, unit },
    });
    if (i > 2)
      await rpc(mia, 'check_shopping', {
        ...a,
        id: item.id,
        v: 1,
        checked: true,
      });
  }
  const {
    origin,
    pages: [page, peer],
  } = await openBrowserSessions(t, fixture, [mia, elisa], 17);
  const dir = 'test-results/mobile';
  await mkdir(dir, { recursive: true });
  for (const [name, path] of [
    ['start', '/'],
    ['vorrat', '/inventory'],
    ['einkauf', '/shopping'],
  ]) {
    await page.goto(origin + path);
    if (name === 'vorrat')
      await page.getByRole('heading', { name: 'Kühlschrank' }).waitFor();
    if (name === 'einkauf')
      await page
        .getByText(/Elisa ·/)
        .first()
        .waitFor();
    else
      await page.getByText('Für Elisa reserviert', { exact: true }).waitFor();
    await page
      .getByText('Synchronisation wird aufgebaut …', { exact: false })
      .waitFor({ state: 'hidden' });
    for (const width of [320, 360, 375, 390, 414, 430, 768, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      for (const size of ['100%', '200%']) {
        const fits = await page.evaluate((size) => {
          document.documentElement.style.fontSize = size;
          const controls = [
            ...document.querySelectorAll(
              '.review-screen a,.review-screen button,.review-screen input,.bottom-nav a,.bottom-nav button',
            ),
          ]
            .map((el) =>
              (el.closest('.shopping-check') ?? el).getBoundingClientRect(),
            )
            .filter((r) => r.width && r.height);
          return (
            document.documentElement.scrollWidth <= innerWidth &&
            controls.every((r) => r.height >= 44 && r.width >= 44)
          );
        }, size);
        assert.ok(fits, name + ' ' + width + ' ' + size);
      }
      await page.evaluate(() => {
        document.documentElement.style.fontSize = '100%';
      });
      if ([320, 768, 1280].includes(width)) {
        await mkdir('test-results/mobile', { recursive: true });
        await page.screenshot({
          path: 'test-results/mobile/' + name + '-' + width + '.png',
        });
      }
      if (width === 390)
        await page.screenshot({ path: dir + '/' + name + '.png' });
    }
    await page.setViewportSize({ width: 390, height: 844 });
  }
  await peer.goto(origin + '/shopping');
  await page.getByRole('checkbox', { name: 'Äpfel' }).click();
  await peer
    .getByRole('region', { name: 'Eingekauft', exact: true })
    .getByRole('checkbox', { name: 'Äpfel', checked: true })
    .waitFor();
  await page.getByRole('button', { name: 'Aktionen für Äpfel' }).click();
  await page.getByRole('button', { name: 'Äpfel entfernen' }).click();
  await page.getByRole('button', { name: 'Abbrechen' }).click();
  await page.goto(origin);
  await page
    .getByRole('link', { name: '1 Lebensmittel ohne Ablaufdatum' })
    .click();
  await page.getByRole('link', { name: /Haferflocken/ }).waitFor();
  assert.equal(await page.locator('.product-row').count(), 1);
  await page.getByRole('button', { name: 'Filter', exact: true }).click();
  assert.equal(
    await page.getByLabel('Status', { exact: true }).inputValue(),
    'missing',
  );
  await page.getByLabel('Ansicht', { exact: true }).selectOption('date');
  await page.getByRole('button', { name: 'Filter', exact: true }).click();
  await page.locator('.product-row').click();
  await page.goBack();
  await page.getByRole('link', { name: /Haferflocken/ }).waitFor();
  await page
    .getByRole('button', { name: 'Suche und Filter zurücksetzen' })
    .click();
  await page.getByRole('link', { name: /Naturjoghurt/ }).click();
  await page.getByText('Nature, ohne Zuckerzusatz.').waitFor();
  await page.getByRole('link', { name: 'Bearbeiten', exact: true }).click();
  await page
    .getByLabel('Beschreibung (optional)')
    .fill('Geöffnet, fürs Frühstück.');
  await peer.goto(origin + '/inventory/' + ids[0]);
  await page.getByRole('button', { name: 'Änderungen speichern' }).click();
  await peer.getByText('Geöffnet, fürs Frühstück.').waitFor();
  await page
    .getByRole('status')
    .filter({ hasText: 'wurde aktualisiert' })
    .waitFor({ state: 'hidden' });
  await rpc(elisa, 'create_item', {
    ...b,
    fields: {
      name: 'Vollmilch',
      unit: 'Liter',
      quantity: '1',
      category: 'Milchprodukte',
      location: 'Kühlschrank',
      expiry_date: day(9),
      date_type: 'unbekannt',
    },
    ack: false,
  });
  await page.goto(origin + '/inventory');
  await page.locator('.batch summary').click();
  assert.match(await page.locator('.batch summary').innerText(), /3 Liter/);
  assert.equal(await page.locator('.batch .product-row').count(), 2);
  // Der vollständige Feldsatz älterer Clients enthält noch keine Beschreibung.
  const legacy = {
    name: 'Joghurt nature',
    quantity: '2',
    unit: 'Stück',
    category: 'Milchprodukte',
    location: 'Kühlschrank',
    expiry_date: day(0),
    date_type: 'unbekannt',
    barcode: null,
  };
  await rpc(elisa, 'edit_item', {
    ...b,
    id: ids[0],
    v: 2,
    fields: legacy,
    ack: false,
  });
  await peer.getByRole('heading', { name: 'Joghurt nature' }).waitFor();
  await peer.getByText('Geöffnet, fürs Frühstück.').waitFor();
  await rpc(elisa, 'edit_item', {
    ...b,
    id: ids[0],
    v: 3,
    fields: { ...legacy, description: null },
    ack: false,
  });
  await peer
    .getByText('Geöffnet, fürs Frühstück.')
    .waitFor({ state: 'hidden' });
  console.log(
    'Zwei Konten, Migration, Produktbeschreibung, Datum, Reservierung, Einkaufsabgleich, Gruppierung, Filterrückkehr und 8 Breiten geprüft.',
  );
});
