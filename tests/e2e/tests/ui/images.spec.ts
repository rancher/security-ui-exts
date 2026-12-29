// spec: specs/ui/images.md
// seed: tests/seed.spec.ts

import { test, expect } from '../../fixture/fixture';

test.describe('Images', { tag: '@ui' }, () => {
  test('page loads with the "Images" heading', { tag: '@smoke' }, async({ imagesPage }) => {
    await imagesPage.open();
    await expect(imagesPage.page).toHaveURL(/imageScanner\/images/);
    await expect(imagesPage.title).toHaveText('Images');
  });

  // One page load, one step per area; soft assertions report every missing element, not just the first.
  // The search box and filters are only rendered when there are images, so they're checked in the
  // @needs-data test below.
  test('shows the report buttons and image table', async({ imagesPage }) => {
    await imagesPage.open();
    await test.step('report buttons', async() => {
      await expect.soft(imagesPage.downloadFullReportButton).toBeVisible();
      await expect.soft(imagesPage.downloadCustomReportButton).toBeVisible();
      await expect.soft(imagesPage.downloadCustomReportButton).toBeDisabled();
    });

    await test.step('"Group by repository" is unchecked', async() => {
      await expect.soft(imagesPage.groupByRepositoryCheckbox).toBeVisible();
      await expect.soft(imagesPage.groupByRepositoryCheckbox).not.toBeChecked();
    });

    await test.step('table columns and rows or empty state', async() => {
      for (const name of ['Image reference', 'Affecting CVEs', 'In use', 'Repository', 'Registry', 'Platform', 'Digest']) {
        await expect.soft(imagesPage.table.columnHeader(name)).toBeVisible();
      }
      await expect.soft(imagesPage.table.rows.first().or(imagesPage.table.emptyState)).toBeVisible();
    });
  });

  test('shows the filters and enables the full report when images exist', { tag: '@needs-data' }, async({ imagesPage }) => {
    await imagesPage.open();
    // The filters only render once the table has rows
    await expect(imagesPage.table.rows.first()).toBeVisible();

    await test.step('image reference search is empty', async() => {
      await expect.soft(imagesPage.imageSearch).toBeVisible();
      await expect.soft(imagesPage.imageSearch).toHaveValue('');
    });

    await test.step('filters default to "Any"', async() => {
      await expect.soft(imagesPage.severityFilter).toContainText('Any');
      await expect.soft(imagesPage.inUseFilter).toContainText('Any');
      await expect.soft(imagesPage.repositoryFilter).toContainText('Any');
      await expect.soft(imagesPage.registryFilter).toContainText('Any');
      await expect.soft(imagesPage.platformFilter).toContainText('Any');
    });

    await test.step('"Download full report" is enabled', async() => {
      await expect.soft(imagesPage.downloadFullReportButton).toBeEnabled();
    });
  });

  // Regression for #861: a selected row could not be unselected. Selecting is client-side only; no report button is clicked.
  test('image rows can be selected and unselected', { tag: '@needs-data' }, async({ imagesPage }) => {
    await imagesPage.open();
    const { table, downloadCustomReportButton } = imagesPage;

    await expect(table.rows.first()).toBeVisible();
    await expect(table.rowCheckbox(0)).not.toBeChecked();
    await expect(downloadCustomReportButton).toBeDisabled();

    await test.step('select and unselect the first row', async() => {
      await table.rowCheckbox(0).click();
      await expect(table.rowCheckbox(0)).toBeChecked();
      await expect.soft(downloadCustomReportButton).toBeEnabled();

      await table.rowCheckbox(0).click();
      await expect.soft(table.rowCheckbox(0)).not.toBeChecked();
      await expect.soft(downloadCustomReportButton).toBeDisabled();
    });

    await test.step('select all and unselect all', async() => {
      await table.selectAllCheckbox.click();
      await expect(table.selectAllCheckbox).toBeChecked();
      await expect.soft(table.rowCheckboxes({ checked: false })).toHaveCount(0);
      await expect.soft(downloadCustomReportButton).toBeEnabled();

      await table.selectAllCheckbox.click();
      await expect.soft(table.selectAllCheckbox).not.toBeChecked();
      await expect.soft(table.rowCheckboxes({ checked: true })).toHaveCount(0);
      await expect.soft(downloadCustomReportButton).toBeDisabled();
    });
  });

  // Regression for #863: the shell's table replaced the forked one. Image references repeat once per platform.
  test('table sorts and groups by repository', { tag: '@needs-data' }, async({ imagesPage }) => {
    await imagesPage.open();
    const {
      table, imageReferenceCells, groupSubTable, groupByRepositoryCheckbox
    } = imagesPage;
    const imageReferenceHeader = table.columnHeader('Image reference');
    // expect.poll has no .soft shorthand; a wrong order should not hide the grouping steps.
    const softExpect = expect.configure({ soft: true });

    await expect(table.rows.first()).toBeVisible();
    await expect.soft(imageReferenceHeader).toHaveAttribute('aria-sort', 'ascending');

    const before = await imageReferenceCells.allInnerTexts();
    const distinct = new Set(before).size;
    const ascending = [...before].sort((a, b) => a.localeCompare(b));

    await test.step('sort by image reference descending', async(step) => {
      step.skip(distinct < 2, `Needs at least 2 distinct image references, found ${ distinct }`);

      await imageReferenceHeader.click();
      await expect(imageReferenceHeader).toHaveAttribute('aria-sort', 'descending');
      await softExpect.poll(() => imageReferenceCells.allInnerTexts()).toEqual([...ascending].reverse());
      await expect.soft(imageReferenceCells.first()).not.toHaveText(before[0]);
    });

    await test.step('sort by image reference ascending', async(step) => {
      step.skip(distinct < 2, `Needs at least 2 distinct image references, found ${ distinct }`);

      await imageReferenceHeader.click();
      await expect(imageReferenceHeader).toHaveAttribute('aria-sort', 'ascending');
      await softExpect.poll(() => imageReferenceCells.allInnerTexts()).toEqual(ascending);
    });

    await test.step('group by repository', async() => {
      await groupByRepositoryCheckbox.check();
      await expect(groupByRepositoryCheckbox).toBeChecked();
      await expect.soft(table.columnHeader('Repository')).toBeVisible();
      await expect.soft(table.columnHeader('Vulnerabilities')).toBeVisible();
      await expect.soft(table.columnHeader('Registry')).toBeVisible();
      await expect.soft(imageReferenceHeader).toHaveCount(0);
      await expect(table.rows.first()).toBeVisible();
    });

    await test.step('expand and collapse a group', async() => {
      await table.rowExpandToggle(0).click();
      await expect.soft(groupSubTable.columnHeader('Image reference')).toBeVisible();
      await expect.soft(groupSubTable.rows.first()).toBeVisible();

      await table.rowExpandToggle(0).click();
      await expect.soft(groupSubTable.root).toHaveCount(0);
    });

    await test.step('ungroup', async() => {
      await groupByRepositoryCheckbox.uncheck();
      await expect(groupByRepositoryCheckbox).not.toBeChecked();
      await expect.soft(imageReferenceHeader).toBeVisible();
      await expect.soft(table.columnHeader('Digest')).toBeVisible();
      await expect.soft(table.columnHeader('Vulnerabilities')).toHaveCount(0);
      await expect.soft(table.rows.first()).toBeVisible();
    });
  });

  // Regression for #832: the list must not download full reports or managedFields.
  test('requests report summaries only', async({ imagesPage }) => {
    const reportListRequest = imagesPage.waitForReportListRequest();

    await imagesPage.open();
    // Resolving proves the request was made, even when the table is empty.
    const request = await reportListRequest;

    await test.step('the list request asks for summaries only', async() => {
      await expect.soft(request.url()).toContain('exclude=metadata.managedFields');
      await expect.soft(request.url()).toContain('exclude=report.results');
    });
  });

  // Regression for #847: on first load the table and filters disappeared for 1-2 seconds and a
  // "'set' on proxy ... imageReference" TypeError was logged.
  test('table and filters stay visible after loading', { tag: '@needs-data' }, async({ imagesPage }) => {
    const errors = imagesPage.collectPageErrors();

    await imagesPage.open();

    // The flicker happened between the loading row and the data, i.e. BEFORE the first row shows up, so sampling
    // must start as soon as the page title is there, not after the rows are visible.
    await test.step('the table never disappears from the title to 3 seconds after the rows appear', async() => {
      const hidden: string[] = [];
      const start = Date.now();
      let rowsSeenAt: number | undefined;

      // A polling assertion rather than a sleep: sample every 100 ms. The returned value is how long the rows have
      // been visible, so the poll ends 3 seconds after they appear.
      await expect.poll(async() => {
        const elapsed = Date.now() - start;

        for (const name of await imagesPage.hiddenTableAndFilters(rowsSeenAt !== undefined)) {
          hidden.push(`${ name } at ${ elapsed }ms`);
        }

        if (rowsSeenAt === undefined && await imagesPage.table.rows.first().isVisible()) {
          rowsSeenAt = Date.now();
        }

        return rowsSeenAt === undefined ? 0 : Date.now() - rowsSeenAt;
      }, {
        intervals: [100], timeout: 40_000, message: 'sampling until the rows have been visible for 3 seconds'
      }).toBeGreaterThanOrEqual(3_000);

      await expect.soft(hidden, 'hidden while sampling').toEqual([]);
    });

    await test.step('no imageReference error is logged', async() => {
      // Rancher logs an unrelated "Can not add a notification with the same id" error, so only match imageReference.
      await expect.soft(errors.filter((message) => message.includes('imageReference'))).toEqual([]);
    });
  });
});
