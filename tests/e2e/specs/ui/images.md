# Images UI Tests

## Application Overview

Test plan for the Images page, which displays scanned container images with filtering and download capabilities.

One scenario = one test; each numbered step = one `test.step` with soft assertions (see `CLAUDE.md`).

## Test Scenarios

### 1. Images

**Seed:** `tests/seed.spec.ts`

#### 1.1. page loads with the "Images" heading

**File:** `tests/ui/images.spec.ts`

**Tags:** @ui @smoke

**Steps:**
  1. Navigate to /imageScanner/images
    - expect: URL matches imageScanner/images
    - expect: Page heading reads 'Images'

#### 1.2. shows the report buttons and image table

**File:** `tests/ui/images.spec.ts`

**Tags:** @ui

The search box and filters are not rendered while the Images table is empty (intended UX), so they are
covered by 1.3, which runs with seeded images.

**Steps:**
  1. report buttons
    - expect: 'Download full report' button is visible
    - expect: 'Download custom report' button is visible and disabled (nothing selected)
    - expect: Note: Do not click either button - it triggers a download
  2. "Group by repository" is unchecked
    - expect: Checkbox 'Group by repository' is visible and unchecked
  3. table columns and rows or empty state
    - expect: Column headers: Image reference, Affecting CVEs, In use, Repository, Registry, Platform, Digest
    - expect: Either image rows or 'There are no rows to show.' is visible - accept both

#### 1.3. shows the filters and enables the full report when images exist

**File:** `tests/ui/images.spec.ts`

**Tags:** @ui @needs-data

**Steps:**
  1. Wait for the table to show image rows
    - expect: At least one image row is visible (the filters only render once there are rows)
  2. image reference search is empty
    - expect: Search box is visible and empty
  3. filters default to "Any"
    - expect: Severity, In use, Repository, Registry and Platform filters all show 'Any'
  4. "Download full report" is enabled
    - expect: 'Download full report' button is enabled

#### 1.4. requests report summaries only

**File:** `tests/ui/images.spec.ts`

**Tags:** @ui

Regression test for #832: the Images list must not download full vulnerability reports (`report.results`) or
`managedFields`. The check is on the request, not on rows, so it must pass on an empty cluster.

**Steps:**
  1. Register a listener for the vulnerability report list request, then navigate to /imageScanner/images
    - expect: The listener is registered before `page.goto`, so the request fired during page load is not missed
    - expect: It matches only the list URL (path ends in `/storage.sbomscanner.kubewarden.io.vulnerabilityreports`), not single-report URLs (`.../vulnerabilityreports/<ns>/<name>`)
    - expect: Page heading reads 'Images'
  2. the list request asks for summaries only
    - expect: A list request to `storage.sbomscanner.kubewarden.io.vulnerabilityreports` was made (even when the table is empty)
    - expect: Its URL contains `exclude=metadata.managedFields`
    - expect: Its URL contains `exclude=report.results`
    - expect: Note: The URL also carries `pagesize=100000`; do not assert on it or on parameter order
    - expect: Note: Do not click Download full report or open an image - those fetch full reports by design

#### 1.5. image rows can be selected and unselected

**File:** `tests/ui/images.spec.ts`

**Tags:** @ui @needs-data

Regression test for #861: a selected row could not be unselected. Selecting only changes client-side state; never click
either report button. The list is not paginated, and there is no "N selected" text.

**Steps:**
  1. Wait for the table to show image rows
    - expect: At least one image row is visible
    - expect: The first row's checkbox is unchecked and 'Download custom report' is disabled
  2. select and unselect the first row
    - expect: After clicking the first row's checkbox it is checked and 'Download custom report' is enabled
    - expect: After clicking it again it is unchecked and 'Download custom report' is disabled
  3. select all and unselect all
    - expect: After clicking the header checkbox ('Table group selection checkbox') it is checked, no row checkbox is unchecked, and 'Download custom report' is enabled
    - expect: After clicking it again it is unchecked, no row checkbox is checked, and 'Download custom report' is disabled

#### 1.6. table and filters stay visible after loading

**File:** `tests/ui/images.spec.ts`

**Tags:** @ui @needs-data

Regression test for #847: on first load the table and filters disappeared for 1-2 seconds and the console logged
`TypeError: 'set' on proxy: trap returned falsish for property 'imageReference'`.

**Steps:**
  1. Start collecting console errors and page errors, then navigate to /imageScanner/images
    - expect: The collector is registered before `page.goto`
    - expect: At least one image row is visible
  2. the table and filters stay visible
    - expect: Sampled every 250 ms for 3 seconds (a polling assertion, not a sleep), the table, its first row, the search box and the Severity, In use, Repository, Registry and Platform filters are visible in every sample
  3. no imageReference error is logged
    - expect: No collected console or page error mentions `imageReference`
    - expect: Note: Do not assert zero console errors; Rancher logs an unrelated "Can not add a notification with the same id" error

#### 1.7. table sorts and groups by repository

**File:** `tests/ui/images.spec.ts`

**Tags:** @ui @needs-data

Regression test for #863 (the forked table was replaced by the shell's). The table starts sorted ascending by Image
reference and is not paginated, so the sort covers every row. Image references repeat once per platform.

**Steps:**
  1. Wait for the table to show image rows
    - expect: At least one image row is visible
    - expect: The 'Image reference' header is sorted ascending (`aria-sort`)
  2. sort by image reference descending (skipped, with a message, if there are fewer than 2 distinct image references)
    - expect: After clicking the 'Image reference' header it is sorted descending
    - expect: The first row's image reference changed, and the rows are in descending order
  3. sort by image reference ascending (same skip condition)
    - expect: After clicking the header again it is sorted ascending and the rows are in the reverse order of step 2
  4. group by repository
    - expect: After checking 'Group by repository' it is checked, the Repository, Vulnerabilities and Registry headers are shown, and Image reference is not
    - expect: At least one group row is visible
  5. expand and collapse a group
    - expect: After clicking the first group's expand toggle, a sub-table with an 'Image reference' header and at least one image row is shown
    - expect: After clicking the toggle again, the sub-table is gone
  6. ungroup
    - expect: After unchecking 'Group by repository' it is unchecked, the Image reference and Digest headers are back, Vulnerabilities is gone, and image rows are visible
    - expect: Note: Do not assert row or group counts

#### 1.8. most severe panel lists each CVE and package once

**File:** `tests/ui/images.spec.ts`

**Tags:** @ui @needs-data

Regression test for #849: the "Most severe, affecting vulnerabilities" panel on the image details page listed the
same CVE and package more than once. The panel always renders 5 rows and pads with empty placeholder rows; it leaves
out suppressed vulnerabilities and keeps one row per CVE + package (the table below keeps one per CVE + package +
installed version). The same CVE can legitimately appear for different packages, so compare the pair.

**Steps:**
  1. Navigate to /imageScanner/images and open the first image
    - expect: At least one image row is visible
    - expect: After clicking the first row's image reference link, the URL matches `imageScanner/images/<namespace>/<name>` and the heading starts with 'Image:'
    - expect: The panel 'Most severe, affecting vulnerabilities' is visible
  2. Read the panel rows
    - expect: Each real row gives a CVE ID (its link text) and a package name; empty placeholder rows are ignored
  3. the panel lists at least one vulnerability
    - expect: At least one row was read (hard check, steps 4-6 compare against it)
  4. the panel lists at most 5 vulnerabilities
    - expect: No more than 5 rows
  5. no CVE and package pair is listed twice
    - expect: No two rows share the same (CVE ID, package) pair
  6. suppressed vulnerabilities are not in the panel (skipped, with a message, if Exploitability = Suppressed returns no rows)
    - expect: Choose 'Suppressed' in the vulnerabilities table's 'Exploitability' filter; the table is not paginated, so all rows are shown
    - expect: If the table shows 'There are no rows to show.', skip the step with a message - do not invent data
    - expect: Otherwise read the (CVE ID, package) pairs of the rows, then choose 'Affected' and drop the pairs that are also affected (same CVE and package, different installed version, so the panel may list them)
    - expect: None of the remaining suppressed pairs is in the panel
    - expect: Note: The filter only changes client-side table state; never click Download or any row action
