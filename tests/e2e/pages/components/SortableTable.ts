import { Locator } from '@playwright/test';

// Rancher's SortableTable / PaginatedResourceTable (rows carry data-testid="sortable-table-<i>-row").
export class SortableTable {
  readonly rows: Locator;
  readonly emptyState: Locator;
  readonly selectAllCheckbox: Locator;

  constructor(readonly root: Locator) {
    this.rows = root.getByTestId(/^sortable-table-\d+-row$/);
    this.emptyState = root.getByText('There are no rows to show.');
    this.selectAllCheckbox = root.getByRole('checkbox', { name: 'Table group selection checkbox' });
  }

  columnHeader(name: string): Locator {
    return this.root.getByRole('columnheader', { name, exact: true });
  }

  // The ⋮ button at the end of a row, named "More actions - <namespace>/<name>".
  rowActionButton(index: number): Locator {
    return this.root.getByTestId(`sortable-table-${index}-action-button`);
  }

  // The resource name link in a row, which opens its detail page.
  rowLink(index: number): Locator {
    return this.root.getByTestId(`sortable-table-${index}-row`).getByRole('link').first();
  }

  // The selection checkbox of a row. The real <input> is aria-hidden, so this resolves to Rancher's
  // span[role=checkbox][aria-checked].
  rowCheckbox(index: number): Locator {
    return this.root.getByTestId(`sortable-table-${index}-checkbox`).getByRole('checkbox');
  }

  // All row checkboxes, optionally only the checked (or only the unchecked) ones.
  rowCheckboxes(options?: { checked?: boolean }): Locator {
    return this.root.getByRole('checkbox', { name: /^Table row selection checkbox/, ...options });
  }

  // The expand arrow of a group row. It has no role or label (only an <i data-title="Toggle Expand">), so CSS is
  // the only hook. Expanded sub-tables reuse the same row testids, but only the group row has .row-expand.
  rowExpandToggle(index: number): Locator {
    return this.root.getByTestId(`sortable-table-${index}-row`).locator('.row-expand');
  }
}
