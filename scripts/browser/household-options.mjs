import assert from 'node:assert/strict';
import { test } from 'node:test';
import { apiFixture } from '../database/api-fixture.mjs';
import { operationId } from '../database/fixtures.mjs';
import { openBrowserSessions } from './sessions.mjs';

test('Haushaltsname, eigene Vorratsauswahl und Produktsymbol über zwei Sitzungen', async (t) => {
  const dir = 'test-results/mobile';
  const f = apiFixture(t);
  const [owner, member, neighbour] = await Promise.all(
    ['Nina', 'Lea', 'Luca'].map(f.profiled),
  );
  const send = (user, name, args) =>
    f.rpc(user, name, { op: operationId(), ...args });
  f.success(await send(owner, 'create_household', { name: 'WG Sonnenrain' }));
  f.success(await send(neighbour, 'create_household', { name: 'Nachbarhaus' }));
  const a = await f.context(owner),
    outside = await f.context(neighbour);
  const invitation = await f.makeInvite(owner, a);
  f.success(await send(member, 'join_household', { token: invitation.token }));
  const b = await f.context(member);
  const version = async () => (await f.rows(owner, 'households'))[0].version;
  f.error(
    await send(member, 'configure_household', {
      ...b,
      v: await version(),
      kind: 'name',
      label: 'Anderer Name',
    }),
    'FORBIDDEN',
  );
  f.error(
    await send(neighbour, 'configure_household', {
      ...a,
      v: await version(),
      kind: 'category',
      label: 'Privat',
    }),
    'FORBIDDEN',
  );

  const {
    origin,
    pages: [page, peer],
  } = await openBrowserSessions(t, f, [owner, member], 18);
  await Promise.all([page, peer].map((p) => p.goto(origin + '/household')));
  const toggle = (p, title) =>
    p.getByRole('button', { name: new RegExp('^' + title) });
  await toggle(page, 'Haushaltsname').click();
  await page.getByLabel('Haushaltsname', { exact: true }).fill('WG am Bach');
  await page.getByRole('button', { name: 'Namen speichern' }).click();
  await peer.getByRole('heading', { name: 'WG am Bach' }).waitFor();
  assert.equal(await toggle(peer, 'Haushaltsname').count(), 0);
  await toggle(peer, 'Lagerorte').click();
  await peer.getByLabel('Neuer Lagerort').fill('Kellerregal');
  await peer.getByRole('button', { name: 'Lagerort hinzufügen' }).click();
  await peer.getByRole('listitem').filter({ hasText: 'Kellerregal' }).waitFor();
  await peer.getByLabel('Neuer Lagerort').fill(' kellerregal ');
  assert.equal(
    await peer
      .getByRole('button', { name: 'Lagerort hinzufügen' })
      .isDisabled(),
    true,
  );
  // Erst weiterschreiben, wenn diese Sitzung den neuen Haushaltsstand anzeigt.
  await toggle(page, 'Lagerorte').click();
  await page.getByRole('listitem').filter({ hasText: 'Kellerregal' }).waitFor();
  await toggle(page, 'Kategorien').click();
  await page.getByLabel('Neue Kategorie').fill('Eingemachtes');
  await page.getByRole('button', { name: 'Kategorie hinzufügen' }).click();
  await page
    .getByRole('listitem')
    .filter({ hasText: 'Eingemachtes' })
    .waitFor();
  for (const [screen, title] of [
    [page, 'Kategorien'],
    [peer, 'Lagerorte'],
  ]) {
    const viewport = screen.viewportSize();
    for (const width of [320, 360, 375, 390, 414, 430, 768]) {
      await screen.setViewportSize({ ...viewport, width });
      const header = await toggle(screen, title).boundingBox();
      const badge = await screen
        .getByRole('list', { name: title, exact: true })
        .getByRole('listitem')
        .first()
        .boundingBox();
      assert.ok(
        header && badge && badge.y - (header.y + header.height) >= 16,
        `${title} bei ${width} px: Abstand zur ersten Marke`,
      );
    }
    await screen.setViewportSize(viewport);
  }
  const revision = await version();
  f.error(
    await send(owner, 'configure_household', {
      ...a,
      v: revision - 1,
      kind: 'name',
      label: 'Alter Entwurf',
    }),
    'STALE',
  );
  f.error(
    await send(member, 'configure_household', {
      ...b,
      v: revision,
      kind: 'category',
      label: '  eingemachtes ',
    }),
    'INVALID',
  );
  const replay = {
    op: operationId(),
    ...b,
    v: revision,
    kind: 'location',
    label: '  Speisekammer  ',
  };
  const receipt = f.success(await f.rpc(member, 'configure_household', replay));
  assert.deepEqual(await f.rpc(member, 'configure_household', replay), receipt);
  assert.deepEqual(
    (await f.rows(neighbour, 'households'))[0].custom_locations,
    [],
  );
  const fields = {
    name: 'Apfelmus',
    category: 'Eingemachtes',
    location: 'Kellerregal',
    unit: 'Liter',
    quantity: '1.5',
    symbol: '🍎',
  };
  for (const invalid of [
    fields,
    { ...fields, category: 'Sonstiges' },
    { ...fields, location: null },
  ])
    f.error(
      await send(neighbour, 'create_item', {
        ...outside,
        fields: invalid,
        ack: false,
      }),
      'INVALID',
    );
  f.error(
    await send(member, 'create_item', {
      ...b,
      fields: { ...fields, symbol: 'Apfel' },
      ack: false,
    }),
    'INVALID',
  );

  await toggle(page, 'Lagerorte').click();
  await page
    .getByRole('listitem')
    .filter({ hasText: 'Speisekammer' })
    .waitFor();
  await page
    .locator('.household-options')
    .screenshot({ path: dir + '/haushalt-einrichten.png' });
  await peer.goto(origin + '/capture/manual');
  await peer.getByLabel('Produktname', { exact: true }).fill('Apfelmus');
  await peer
    .getByLabel('Kategorie', { exact: true })
    .selectOption(fields.category);
  await peer.getByLabel('Einheit', { exact: true }).selectOption(fields.unit);
  await peer.getByLabel('Menge', { exact: true }).fill('1,5');
  await peer.getByLabel('Lagerort (optional)').selectOption(fields.location);
  await peer.getByLabel('Produktsymbol (optional)').selectOption(fields.symbol);
  await page.goto(origin + '/inventory');
  await peer
    .getByRole('button', { name: 'Zum Vorrat hinzufügen', exact: true })
    .click();
  await page
    .getByRole('heading', { name: 'Kellerregal', exact: true })
    .waitFor();
  const row = page.getByRole('link', { name: /Apfelmus/ });
  assert.equal(await row.locator('.chosen-symbol').textContent(), '🍎');
  await page
    .getByRole('region', { name: 'Kellerregal', exact: true })
    .screenshot({
      path: dir + '/eigenes-produktsymbol.png',
    });
  await page.getByRole('button', { name: 'Filter', exact: true }).click();
  await page
    .getByLabel('Lagerort', { exact: true })
    .selectOption(fields.location);
  await page.getByLabel('Kategorie', { exact: true }).selectOption('Getränke');
  await page.getByText('Keine passenden Lebensmittel gefunden.').waitFor();
  await page
    .getByLabel('Kategorie', { exact: true })
    .selectOption(fields.category);
  await row.click();
  await page.getByRole('heading', { name: 'Apfelmus' }).waitFor();
  assert.equal(
    await page.locator('.detail-identity .chosen-symbol').textContent(),
    '🍎',
  );
  const [item] = await f.rows(owner, 'active_inventory');
  const legacy = {
    ...fields,
    barcode: null,
    date_type: null,
    expiry_date: null,
  };
  delete legacy.symbol;
  f.success(
    await send(member, 'edit_item', {
      ...b,
      id: item.id,
      v: item.version,
      fields: legacy,
      ack: false,
    }),
  );
  assert.equal((await f.rows(owner, 'active_inventory'))[0].symbol, '🍎');
  await page.getByRole('link', { name: 'Bearbeiten', exact: true }).click();
  await page.getByLabel('Produktsymbol (optional)').selectOption('');
  await page.getByRole('button', { name: 'Änderungen speichern' }).click();
  await page.getByRole('heading', { name: 'Apfelmus' }).waitFor();
  assert.equal((await f.rows(owner, 'active_inventory'))[0].symbol, null);

  for (const [kind, label] of [
    ['remove_location', fields.location],
    ['remove_category', fields.category],
  ]) {
    f.error(
      await send(member, 'configure_household', {
        ...b,
        v: await version(),
        kind,
        label,
      }),
      'OPTION_IN_USE',
    );
  }
  await page.goto(origin + '/household');
  assert.equal(await page.locator('header a').count(), 0);
  await toggle(page, 'Lagerorte').click();
  await page.getByRole('button', { name: 'Speisekammer entfernen' }).click();
  await page
    .getByRole('button', { name: 'Speisekammer entfernen' })
    .waitFor({ state: 'detached' });
  assert.deepEqual((await f.rows(member, 'households'))[0].custom_locations, [
    'Kellerregal',
  ]);

  const removePreset = async (label) => {
    const button = page.getByRole('button', {
      name: label + ' entfernen',
      exact: true,
    });
    await button.click();
    await button.waitFor({ state: 'detached' });
  };
  await removePreset('Gefrierfach');
  assert.equal(
    (await f.rows(member, 'households'))[0].default_locations.includes(
      'Gefrierfach',
    ),
    false,
  );
  assert.equal(
    (await f.rows(neighbour, 'households'))[0].default_locations.includes(
      'Gefrierfach',
    ),
    true,
  );
  await toggle(page, 'Kategorien').click();
  await removePreset('Sonstiges');
  await peer.goto(origin + '/capture/manual');
  const category = peer.getByLabel('Kategorie', { exact: true });
  await category.waitFor();
  assert.equal(await category.inputValue(), '');
  assert.equal(
    await category.locator('option').filter({ hasText: 'Sonstiges' }).count(),
    0,
  );
  await peer
    .getByLabel('Produktname', { exact: true })
    .fill('Reis ohne Kategorie');
  await peer.getByRole('button', { name: 'Zum Vorrat hinzufügen' }).click();
  await peer
    .getByRole('heading', { name: 'Lebensmittel hinzugefügt' })
    .waitFor();
  const unassigned = (await f.rows(owner, 'active_inventory')).find(
    (i) => i.name === 'Reis ohne Kategorie',
  );
  assert.equal(unassigned.assigned_category, null);
  const itemUrl = origin + '/inventory/' + unassigned.id;
  for (const width of [320, 390, 768]) {
    await peer.setViewportSize({ width, height: 844 });
    await peer.goto(itemUrl + '/consume');
    await peer
      .getByRole('button', { name: 'Gesamten Bestand entfernen' })
      .waitFor();
    const consumption = await peer
      .locator('.action-screen')
      .evaluate((screen) => {
        const primary = screen
          .querySelector('form > button:last-child')
          .getBoundingClientRect();
        const full = screen
          .querySelector(':scope > button.secondary')
          .getBoundingClientRect();
        return [
          full.top - primary.bottom,
          screen.getBoundingClientRect().bottom - full.bottom,
        ];
      });
    assert.ok(
      consumption.every((gap) => gap >= 12),
      width + ' px · Abstände Verbrauch: ' + consumption.join(', '),
    );
    await peer.goto(itemUrl + '/edit');
    await peer.getByRole('button', { name: 'Änderungen speichern' }).waitFor();
    const gaps = await peer.locator('.action-screen').evaluate((screen) => {
      const save = screen
        .querySelector('form > button:last-child')
        .getBoundingClientRect();
      const cancel = screen
        .querySelector(':scope > button.secondary')
        .getBoundingClientRect();
      const line = screen.querySelector('.deletion').getBoundingClientRect();
      return [cancel.top - save.bottom, line.top - cancel.bottom];
    });
    assert.ok(
      gaps.every((gap) => gap >= 12),
      width + ' px · Abstände Bearbeiten: ' + gaps.join(', '),
    );
  }
  await page.getByLabel('Neue Kategorie').fill('sonstiges');
  await page.getByRole('button', { name: 'Kategorie hinzufügen' }).click();
  await page
    .getByRole('button', { name: 'Sonstiges entfernen', exact: true })
    .waitFor();
  const badgelist = page.getByRole('list', { name: 'Kategorien', exact: true });
  const dimensions = await badgelist
    .getByRole('button')
    .evaluateAll((buttons) =>
      buttons.map((button) => ({
        target: button.getBoundingClientRect().height,
        visible: button.querySelector('.catalog-pill').getBoundingClientRect()
          .height,
      })),
    );
  assert.ok(
    dimensions.length > 1 &&
      dimensions.every((x) => x.target >= 44 && x.visible <= 32),
  );
  await badgelist.screenshot({ path: dir + '/kategorie-marken.png' });
  f.success(
    await send(member, 'configure_household', {
      ...b,
      v: await version(),
      kind: 'location',
      label: 'Gefrierfach',
    }),
  );
  const used = f.success(
    await send(owner, 'create_item', {
      ...a,
      fields: { name: 'Eis', category: 'Sonstiges', location: 'Gefrierfach' },
      ack: false,
    }),
  );
  for (const [kind, label] of [
    ['remove_category', 'Sonstiges'],
    ['remove_location', 'Gefrierfach'],
  ]) {
    f.error(
      await send(member, 'configure_household', {
        ...b,
        v: await version(),
        kind,
        label,
      }),
      'OPTION_IN_USE',
    );
  }
  assert.ok(used.id);
  // Ein Haushalt kann ohne sämtliche Kategorien weiterhin Vorrat erfassen.
  for (const label of (await f.rows(neighbour, 'households'))[0]
    .default_categories) {
    const remoteHome = (await f.rows(neighbour, 'households'))[0];
    f.success(
      await send(neighbour, 'configure_household', {
        ...outside,
        v: remoteHome.version,
        kind: 'remove_category',
        label,
      }),
    );
  }
  f.success(
    await send(neighbour, 'create_item', {
      ...outside,
      fields: { name: 'Tee' },
      ack: false,
    }),
  );
  assert.equal(
    (await f.rows(neighbour, 'active_inventory'))[0].assigned_category,
    null,
  );

  await page.goto(origin + '/shopping');
  for (const [name, store] of [
    ['Milch', 'Migros'],
    ['Salz', ''],
    ['Brot', 'Coop'],
  ]) {
    await page.getByRole('link', { name: 'Eintrag hinzufügen' }).click();
    await page.getByLabel('Produktname', { exact: true }).fill(name);
    await page.getByLabel('Supermarkt (optional)').fill(store);
    await page.getByRole('button', { name: 'Speichern', exact: true }).click();
    await page.getByRole('checkbox', { name, exact: true }).waitFor();
  }
  await peer.goto(origin + '/shopping');
  await page.getByRole('button', { name: 'Aktionen für Salz' }).click();
  await page.getByRole('button', { name: 'Nach oben' }).click();
  const names = (p) => p.locator('.shopping-info strong').allTextContents();
  await peer.waitForFunction(
    () =>
      globalThis.document.querySelector('.shopping-info strong')
        ?.textContent === 'Salz',
  );
  assert.deepEqual(await names(peer), ['Salz', 'Milch', 'Brot']);
  await page.getByLabel('Sortierung').selectOption('store');
  assert.deepEqual(await names(page), ['Brot', 'Milch', 'Salz']);
  await page.reload();
  await page.getByRole('checkbox', { name: 'Milch' }).waitFor();
  assert.deepEqual(await names(page), ['Brot', 'Milch', 'Salz']);
});
