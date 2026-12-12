/**
 * @fileoverview Unit tests for `FilterPanel`.
 *
 * Renders the panel from a manifest held in a real `MapState` and checks that each
 * filter type gets the right control, and that using a control writes the right value
 * to `MapState`: a dropdown's id or null for "All", ticked options in option order or
 * null when none are ticked, and true or null for a boolean.
 *
 * Usage: `npm test -w map-frontend` from the repo root.
 */

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { MapApi } from '../core/map-api';
import { MapState } from '../core/map-state';
import { LayerManifest } from '../core/models';
import { FilterPanel, plural } from './filter-panel';

const LAYER: LayerManifest = {
  id: 'stations',
  title: 'Stations',
  default_visible: true,
  popup_fields: [],
  filters: [
    {
      key: 'project',
      label: 'Project',
      type: 'select',
      options: [
        { value: 1, label: 'Project Alpha' },
        { value: 3, label: 'Project Empty', hint: 'No stations' },
      ],
    },
    {
      key: 'station_type',
      label: 'Station type',
      type: 'multiselect',
      options: [
        { value: 2, label: 'Tide gauge' },
        { value: 1, label: 'Weather station', hint: 'Retired' },
      ],
    },
    { key: 'live', label: 'Live only', type: 'boolean' },
  ],
};

/**
 * Renders the panel with the given layers loaded into MapState.
 *
 * @param layers The manifest.
 * @return The fixture and the state.
 */
async function render(
  layers: readonly LayerManifest[] = [LAYER],
): Promise<{ fixture: ComponentFixture<FilterPanel>; state: MapState }> {
  TestBed.configureTestingModule({
    imports: [FilterPanel],
    providers: [{ provide: MapApi, useValue: { layers: () => of(layers) } }],
  });
  const state = TestBed.inject(MapState);
  state.loadManifest();
  const fixture = TestBed.createComponent(FilterPanel);
  await fixture.whenStable();
  return { fixture, state };
}

/**
 * Finds an element in the panel.
 *
 * @param fixture The rendered panel.
 * @param selector A CSS selector.
 * @return The elements.
 */
function all<T extends Element>(fixture: ComponentFixture<FilterPanel>, selector: string): T[] {
  return [...(fixture.nativeElement as HTMLElement).querySelectorAll<T>(selector)];
}

/**
 * Changes a form control the way a user would.
 *
 * @param element The input or select.
 */
function change(element: HTMLInputElement | HTMLSelectElement): void {
  element.dispatchEvent(new Event('change'));
}

describe('FilterPanel', () => {
  it('renders a labelled dropdown with "All", a checkbox list, and a checkbox', async () => {
    const { fixture } = await render();

    const select = all<HTMLSelectElement>(fixture, 'select')[0];
    expect(select.id).toBe('stations-project');
    expect(
      all<HTMLLabelElement>(fixture, 'label[for="stations-project"]')[0].textContent,
    ).toContain('Project');
    expect(all<HTMLLabelElement>(fixture, 'label[for="stations-project"]')[0].classList).toContain(
      'visually-hidden',
    );
    expect([...select.options].map((o) => o.textContent!.trim())).toEqual([
      'All projects',
      'Project Alpha',
      'Project Empty — No stations',
    ]);
    expect(all(fixture, 'legend')[0].textContent).toBe('Station type');
    expect(all(fixture, 'fieldset input[type=checkbox]').length).toBe(2);
    expect(all(fixture, 'input[type=checkbox]').length).toBe(3);
  });

  it('sets a select to the chosen id, and back to null for "All"', async () => {
    const { fixture, state } = await render();
    const select = all<HTMLSelectElement>(fixture, 'select')[0];

    select.value = '3';
    change(select);
    expect(state.filtersFor('stations')['project']).toBe(3);

    select.value = '';
    change(select);
    expect(state.filtersFor('stations')['project']).toBeNull();
  });

  it('keeps ticked options in option order, and null when none are ticked', async () => {
    const { fixture, state } = await render();
    const [tide, weather] = all<HTMLInputElement>(fixture, 'fieldset input');

    weather.checked = true;
    change(weather);
    tide.checked = true;
    change(tide);
    expect(state.filtersFor('stations')['station_type']).toEqual([2, 1]);

    tide.checked = false;
    change(tide);
    weather.checked = false;
    change(weather);
    expect(state.filtersFor('stations')['station_type']).toBeNull();
  });

  it('sets a boolean to true when checked, and to no filter when unchecked', async () => {
    const { fixture, state } = await render();
    const live = all<HTMLInputElement>(fixture, 'input[type=checkbox]')[2];

    live.checked = true;
    change(live);
    expect(state.filtersFor('stations')['live']).toBe(true);

    live.checked = false;
    change(live);
    expect(state.filtersFor('stations')['live']).toBeNull();
  });

  it('reflects values already in MapState', async () => {
    const { fixture, state } = await render();
    state.setFilter('stations', 'project', 3);
    state.setFilter('stations', 'station_type', [1]);
    await fixture.whenStable();

    const select = all<HTMLSelectElement>(fixture, 'select')[0];
    expect(select.selectedOptions[0].textContent!.trim()).toBe('Project Empty — No stations');
    expect(all<HTMLInputElement>(fixture, 'fieldset input').map((i) => i.checked)).toEqual([
      false,
      true,
    ]);
  });

  it('offers "Clear filters" only while a filter is set, and it clears them', async () => {
    const { fixture, state } = await render();
    expect(all(fixture, 'button.clear')).toEqual([]);

    state.setFilter('stations', 'project', 1);
    await fixture.whenStable();
    all<HTMLButtonElement>(fixture, 'button.clear')[0].click();
    await fixture.whenStable();

    expect(state.filtersFor('stations')).toEqual({});
    expect(all(fixture, 'button.clear')).toEqual([]);
  });

  it('shows an option hint as a tag in a checkbox list', async () => {
    const { fixture } = await render();
    const tags = all(fixture, 'fieldset .hint').map((el) => el.textContent);
    expect(tags).toEqual(['Retired']);
  });

  it('choosing a project also selects its organization, which stays editable', async () => {
    const withOrganization: LayerManifest = {
      ...LAYER,
      filters: [
        {
          key: 'project',
          label: 'Project',
          type: 'select',
          options: [{ value: 1, label: 'Project Alpha', implies: { organization: 2 } }],
        },
        {
          key: 'organization',
          label: 'Organization',
          type: 'select',
          options: [
            { value: 1, label: 'Test Org A' },
            { value: 2, label: 'Test Org B' },
          ],
        },
      ],
    };
    const { fixture, state } = await render([withOrganization]);
    const [project, organization] = all<HTMLSelectElement>(fixture, 'select');

    project.value = '1';
    change(project);
    await fixture.whenStable();
    expect(organization.selectedOptions[0].textContent!.trim()).toBe('Test Org B');
    expect(organization.disabled).toBe(false);

    organization.value = '1';
    change(organization);
    expect(state.filtersFor('stations')).toEqual({ project: 1, organization: 1 });
  });

  it('the "Filters" button opens and closes the menu on narrow screens', async () => {
    const { fixture } = await render();
    const button = all<HTMLButtonElement>(fixture, 'button.toggle')[0];
    const menu = all<HTMLElement>(fixture, '#map-filter-menu')[0];
    expect(button.getAttribute('aria-controls')).toBe(menu.id);
    expect(button.getAttribute('aria-expanded')).toBe('false');

    button.click();
    await fixture.whenStable();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(menu.classList).toContain('open');

    button.click();
    await fixture.whenStable();
    expect(menu.classList).not.toContain('open');
  });

  it('renders nothing when no visible layer has filters', async () => {
    const { fixture } = await render([{ ...LAYER, filters: [] }]);
    expect(all(fixture, 'details')).toEqual([]);
  });
});

const TREE_LAYER: LayerManifest = {
  id: 'stations',
  title: 'Stations',
  default_visible: true,
  popup_fields: [],
  filters: [
    {
      key: 'station_category',
      label: 'Station categories',
      type: 'tree',
      options: [
        { value: 2, label: 'Tide gauge', children: [{ value: 20, label: 'Water level' }] },
        {
          value: 1,
          label: 'Weather station',
          children: [
            { value: 10, label: 'Air temperature' },
            { value: 12, label: 'Wind speed' },
          ],
        },
        { value: 3, label: 'Buoy', children: [] },
      ],
    },
  ],
};

/**
 * The checkboxes of a rendered tree filter.
 *
 * @param fixture The rendered panel.
 * @return Each type's checkbox, and each child's checkbox by parent value.
 */
function treeBoxes(fixture: ComponentFixture<FilterPanel>): {
  types: HTMLInputElement[];
  children: (parent: number) => HTMLInputElement[];
} {
  return {
    types: all<HTMLInputElement>(fixture, '.tree-row input[type=checkbox]'),
    children: (parent) =>
      all<HTMLInputElement>(fixture, `#stations-station_category-${parent} input[type=checkbox]`),
  };
}

describe('FilterPanel tree filter', () => {
  it('renders each option with a disclosure button for its children, hidden at first', async () => {
    const { fixture } = await render([TREE_LAYER]);

    expect(all(fixture, 'legend')[0].textContent).toBe('Station categories');
    const labels = all(fixture, '.tree-row label').map((el) => el.textContent!.trim());
    expect(labels).toEqual(['Tide gauge', 'Weather station', 'Buoy']);

    const buttons = all<HTMLButtonElement>(fixture, 'button.disclosure');
    expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual([
      'Choices under Tide gauge',
      'Choices under Weather station',
    ]);
    expect(buttons.map((b) => b.getAttribute('aria-expanded'))).toEqual(['false', 'false']);
    const list = all<HTMLUListElement>(fixture, '#stations-station_category-1')[0];
    expect(buttons[1].getAttribute('aria-controls')).toBe(list.id);
    expect(list.hidden).toBe(true);
  });

  it('the disclosure button shows and hides the children', async () => {
    const { fixture } = await render([TREE_LAYER]);
    const button = all<HTMLButtonElement>(fixture, 'button.disclosure')[1];
    const list = all<HTMLUListElement>(fixture, '#stations-station_category-1')[0];

    button.click();
    await fixture.whenStable();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(list.hidden).toBe(false);
    expect([...list.querySelectorAll('label')].map((l) => l.textContent!.trim())).toEqual([
      'Air temperature',
      'Wind speed',
    ]);

    button.click();
    await fixture.whenStable();
    expect(list.hidden).toBe(true);
  });

  it('ticking a type sends the type alone and shows all its children ticked', async () => {
    const { fixture, state } = await render([TREE_LAYER]);
    const { types, children } = treeBoxes(fixture);

    types[1].checked = true;
    change(types[1]);
    await fixture.whenStable();

    expect(state.filtersFor('stations')['station_category']).toEqual([{ parent: 1 }]);
    expect(children(1).map((box) => box.checked)).toEqual([true, true]);
  });

  it('ticking a measurement narrows its type and shows the type partly ticked', async () => {
    const { fixture, state } = await render([TREE_LAYER]);
    const { types, children } = treeBoxes(fixture);

    const wind = children(1)[1];
    wind.checked = true;
    change(wind);
    await fixture.whenStable();

    expect(state.filtersFor('stations')['station_category']).toEqual([{ parent: 1, child: 12 }]);
    expect(types[1].checked).toBe(false);
    expect(types[1].indeterminate).toBe(true);
  });

  it('ticking a partly ticked type selects all of it and clears its measurement ticks', async () => {
    const { fixture, state } = await render([TREE_LAYER]);
    state.setFilter('stations', 'station_category', [{ parent: 1, child: 12 }]);
    await fixture.whenStable();
    const { types } = treeBoxes(fixture);

    types[1].checked = true;
    change(types[1]);
    await fixture.whenStable();

    expect(state.filtersFor('stations')['station_category']).toEqual([{ parent: 1 }]);
    expect(types[1].indeterminate).toBe(false);
  });

  it('combines two types in option order, and clears to no filter', async () => {
    const { fixture, state } = await render([TREE_LAYER]);
    const { types } = treeBoxes(fixture);

    types[1].checked = true;
    change(types[1]);
    types[0].checked = true;
    change(types[0]);
    expect(state.filtersFor('stations')['station_category']).toEqual([
      { parent: 2 },
      { parent: 1 },
    ]);

    types[0].checked = false;
    change(types[0]);
    types[1].checked = false;
    change(types[1]);
    expect(state.filtersFor('stations')['station_category']).toBeNull();
  });

  it('a type with no children has no disclosure button but can be ticked', async () => {
    const { fixture, state } = await render([TREE_LAYER]);
    const buoy = treeBoxes(fixture).types[2];
    expect(all(fixture, '#stations-station_category-3')).toEqual([]);

    buoy.checked = true;
    change(buoy);
    expect(state.filtersFor('stations')['station_category']).toEqual([{ parent: 3 }]);
  });

  it('offers "Clear filters" while a tree value is set', async () => {
    const { fixture, state } = await render([TREE_LAYER]);
    state.setFilter('stations', 'station_category', [{ parent: 2 }]);
    await fixture.whenStable();

    all<HTMLButtonElement>(fixture, 'button.clear')[0].click();
    await fixture.whenStable();
    expect(state.filtersFor('stations')).toEqual({});
    expect(treeBoxes(fixture).types.map((box) => box.checked)).toEqual([false, false, false]);
  });
});

describe('plural', () => {
  it('makes "All …" labels plural', () => {
    expect(plural('project')).toBe('projects');
    expect(plural('organization')).toBe('organizations');
    expect(plural('category')).toBe('categories');
    expect(plural('day')).toBe('days');
    expect(plural('status')).toBe('status');
  });
});
