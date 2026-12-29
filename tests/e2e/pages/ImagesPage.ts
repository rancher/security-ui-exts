import { Locator, Page, Request, expect } from '@playwright/test';
import { SortableTable } from './components/SortableTable';
import { filterSelect } from './components/form';

// SBOMScanner "Vulnerability Scanner > Images".
export class ImagesPage {
  readonly url = '/dashboard/c/local/imageScanner/images';

  // The title is a plain <div class="title"> with no heading role, so CSS is the only stable hook.
  readonly title: Locator;
  readonly downloadFullReportButton: Locator;

  readonly imageSearch: Locator;
  readonly severityFilter: Locator;
  readonly inUseFilter: Locator;
  readonly repositoryFilter: Locator;
  readonly registryFilter: Locator;
  readonly platformFilter: Locator;

  readonly downloadCustomReportButton: Locator;
  readonly groupByRepositoryCheckbox: Locator;
  readonly table: SortableTable;
  readonly tableElement: Locator;
  readonly imageReferenceCells: Locator;
  readonly groupSubTable: SortableTable;

  constructor(readonly page: Page) {
    const main = page.getByRole('main');

    this.title = main.locator('.header-section .title');
    this.downloadFullReportButton = main.getByRole('button', { name: 'Download full report' });

    this.imageSearch = main.getByPlaceholder('Search by name');
    this.severityFilter = filterSelect(main, 'Severity');
    this.inUseFilter = filterSelect(main, 'In use');
    this.repositoryFilter = filterSelect(main, 'Repository');
    this.registryFilter = filterSelect(main, 'Registry');
    this.platformFilter = filterSelect(main, 'Platform');

    this.downloadCustomReportButton = main.getByRole('button', { name: 'Download custom report' });
    this.groupByRepositoryCheckbox = main.getByRole('checkbox', { name: 'Group by repository' });
    this.table = new SortableTable(main);
    this.tableElement = main.getByRole('table').first();
    // First column of the flat (ungrouped) table; one cell per row, so a reference repeats once per platform.
    this.imageReferenceCells = main.getByTestId(/^sortable-cell-\d+-0$/);
    // Expanding a group renders a nested table inside <tr class="sub-row">. Its rows reuse the testids
    // sortable-table-0-row..., so it must be scoped by this CSS class (no role or label exists for it).
    this.groupSubTable = new SortableTable(main.locator('tr.sub-row'));
  }

  // Standard start of a test: navigate and wait for the heading. Use goto() instead when something
  // (a listener, a route) must be set up before the page loads.
  async open() {
    await this.goto();
    await this.expectLoaded();
  }

  async goto() {
    await this.page.goto(this.url);
  }

  // Opens the details page of the first image row (its first link is the image reference). Follow with
  // imageDetailsPage.expectLoaded().
  async openFirstImage() {
    await this.table.rowLink(0).click();
  }

  // Start listening before open()/goto(): the list request fires during page load.
  // Matches the list URL only (not .../vulnerabilityreports/<ns>/<name>). Query params are left out of the
  // predicate on purpose, so a regression fails on the caller's assertion instead of timing out.
  waitForReportListRequest(): Promise<Request> {
    return this.page.waitForRequest(
      (request) => new URL(request.url()).pathname.endsWith('/storage.sbomscanner.kubewarden.io.vulnerabilityreports'),
      { timeout: 30_000 }
    );
  }

  // A cold Rancher load shows a full-page spinner for well over the default 5s.
  async expectLoaded() {
    await expect(this.title).toHaveText('Images', { timeout: 30_000 });
  }

  // Call before open()/goto(). Collects console errors and uncaught page errors as text.
  collectPageErrors(): string[] {
    const errors: string[] = [];

    this.page.on('console', (message) => {
      if (message.type() === 'error') {
        errors.push(message.text());
      }
    });
    this.page.on('pageerror', (error) => errors.push(error.message));

    return errors;
  }

  // Names of the table and filter elements that are not visible right now (empty when all are shown).
  // Before the rows have loaded only the table itself (with its loading row) must be there; the filters and
  // the first row are rendered together with the data, so pass `rowsLoaded` once the first row was seen.
  async hiddenTableAndFilters(rowsLoaded: boolean): Promise<string[]> {
    const elements: Record<string, Locator> = { table: this.tableElement };

    if (rowsLoaded) {
      Object.assign(elements, {
        'first row':         this.table.rows.first(),
        'image search':      this.imageSearch,
        'severity filter':   this.severityFilter,
        'in use filter':     this.inUseFilter,
        'repository filter': this.repositoryFilter,
        'registry filter':   this.registryFilter,
        'platform filter':   this.platformFilter,
      });
    }
    const hidden: string[] = [];

    for (const [name, locator] of Object.entries(elements)) {
      if (!(await locator.isVisible())) {
        hidden.push(name);
      }
    }

    return hidden;
  }
}
