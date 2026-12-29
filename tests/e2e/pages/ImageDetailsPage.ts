import { Locator, Page, expect } from '@playwright/test';
import { SortableTable } from './components/SortableTable';
import { filterSelect } from './components/form';

export interface CvePackagePair {
  cve: string;
  pkg: string;
}

// SBOMScanner "Vulnerability Scanner > Images > <image>". The url holds the image digest, so there is no
// goto()/open(): reach it from the Images list with ImagesPage.openFirstImage(), then call expectLoaded().
export class ImageDetailsPage {
  readonly heading: Locator;

  // "Most severe, affecting vulnerabilities" panel. Neither the panel nor its rows have a role or label (the title
  // is a plain div), so CSS classes are the only hook. Real rows are .cve-row; the empty padding rows are bare .row.
  readonly mostSeverePanel: Locator;
  readonly mostSevereRows: Locator;

  // Both tabs stay in the DOM and the Workloads table reuses the same testids, so scope to the Vulnerabilities
  // tab panel. Its name is "Vulnerabilities (<count>)", so only the prefix is matched.
  readonly vulnerabilitiesTab: Locator;
  readonly vulnerabilitiesTable: SortableTable;
  readonly exploitabilityFilter: Locator;
  // One cell per table row. The cells have no role or label, only data-testid="sortable-cell-<row>-<column>",
  // where the column index skips the selection checkbox: 0 CVE ID, 2 Package, 5 Exploitability.
  readonly cveIdCells: Locator;
  readonly packageCells: Locator;
  readonly exploitabilityCells: Locator;

  constructor(readonly page: Page) {
    const main = page.getByRole('main');

    this.heading = main.getByRole('heading', { level: 1, name: /^Image:/ });

    this.mostSeverePanel = main.locator('.vulnerabilities-section').filter({ hasText: 'Most severe, affecting vulnerabilities' });
    this.mostSevereRows = this.mostSeverePanel.locator('.row.cve-row');

    this.vulnerabilitiesTab = main.getByRole('tabpanel', { name: /^Vulnerabilities/ });
    this.vulnerabilitiesTable = new SortableTable(this.vulnerabilitiesTab);
    this.exploitabilityFilter = filterSelect(this.vulnerabilitiesTab, 'Exploitability');
    this.cveIdCells = this.vulnerabilitiesTab.getByTestId(/^sortable-cell-\d+-0$/);
    this.packageCells = this.vulnerabilitiesTab.getByTestId(/^sortable-cell-\d+-2$/);
    this.exploitabilityCells = this.vulnerabilitiesTab.getByTestId(/^sortable-cell-\d+-5$/);
  }

  // A cold Rancher load shows a full-page spinner for well over the default 5s.
  async expectLoaded() {
    await expect(this.heading).toBeVisible({ timeout: 30_000 });
  }

  // CVE ID and package of every real row of the "Most severe" panel (placeholder rows are not .cve-row).
  async mostSeverePairs(): Promise<CvePackagePair[]> {
    return this.mostSevereRows.evaluateAll((rows) => rows.map((row) => ({
      cve: row.querySelector('a.cve-link')?.textContent?.trim() ?? '',
      pkg: row.querySelector('.package-text')?.textContent?.trim() ?? '',
    })));
  }

  // The options are rendered outside <main>, so they are looked up on the page.
  async filterExploitability(value: 'Any' | 'Affected' | 'Suppressed') {
    await this.exploitabilityFilter.click();
    await this.page.getByRole('option', { name: value, exact: true }).click();
  }

  // Exploitability cells of the rows whose value is not `value`. None are left once the filter has applied;
  // the empty state ("There are no rows to show.") has no such cells.
  exploitabilityCellsOtherThan(value: 'Affected' | 'Suppressed'): Locator {
    return this.exploitabilityCells.filter({ hasNotText: value });
  }

  // CVE ID and package of every row of the vulnerabilities table (it is not paginated, so these are all rows).
  async tablePairs(): Promise<CvePackagePair[]> {
    const cves = await this.cveIdCells.allInnerTexts();
    const packages = await this.packageCells.allInnerTexts();

    return cves.map((cve, i) => ({ cve: cve.trim(), pkg: packages[i]?.trim() ?? '' }));
  }
}
