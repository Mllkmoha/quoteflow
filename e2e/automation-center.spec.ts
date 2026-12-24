import { expect, test } from "@playwright/test";

// Adapted from Prefect's E2E approach for URL-backed filters and persistence.
// Source: https://github.com/PrefectHQ/prefect/blob/main/ui-v2/e2e/runs/runs-flow-runs.spec.ts

const EMAIL_FILTERS = [
  { label: "Pending", value: "PENDING" },
  { label: "Sent", value: "SENT" },
  { label: "Delivered", value: "DELIVERED" },
  { label: "Bounced", value: "BOUNCED" },
  { label: "Failed", value: "FAILED" },
  { label: "Suppressed", value: "SUPPRESSED" },
  { label: "Not tracked", value: "NOT_TRACKED" },
] as const;

function emailFilterButton(page: import("@playwright/test").Page, label: string) {
  return page.getByRole("button", {
    name: `Filter events by email status: ${label}`,
  });
}

function eventCards(page: import("@playwright/test").Page) {
  return page.locator('[aria-label="Automation events"] > article');
}

async function readMetricCount(
  button: import("@playwright/test").Locator,
) {
  const lines = (await button.innerText())
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const count = Number(lines[1]);

  expect(
    Number.isSafeInteger(count),
    `Expected a numeric metric in: ${lines.join(" | ")}`,
  ).toBe(true);

  return count;
}

test.describe("Automation Center - Email delivery filters", () => {
  test.describe.configure({ mode: "serial" });

  test("all seven email filters return matching events and can be toggled off", async ({
    page,
  }) => {
    await page.goto("/automation");

    await expect(
      page.getByRole("heading", {
        name: "Automation Center",
        level: 1,
      }),
    ).toBeVisible();

    const cards = eventCards(page);
    const initialCount = await cards.count();

    expect(initialCount).toBeGreaterThan(0);

    for (const filter of EMAIL_FILTERS) {
      const button = emailFilterButton(page, filter.label);

      await expect(button).toBeVisible();

      const metricCount = await readMetricCount(button);

      await button.click();

      await expect(page).toHaveURL(
        new RegExp(`[?&]emailStatus=${filter.value}(?:&|$)`),
      );
      await expect(button).toHaveAttribute("aria-pressed", "true");

      if (filter.value === "NOT_TRACKED") {
        await expect(cards).toHaveCount(metricCount);

        for (const card of await cards.all()) {
          await expect(card).toContainText("Not tracked");
        }
      } else if (metricCount === 0) {
        await expect(cards).toHaveCount(0);
        await expect(
          page.getByRole("heading", {
            name: "No events match these filters",
          }),
        ).toBeVisible();
      } else {
        await expect(cards.first()).toBeVisible();

        for (const card of await cards.all()) {
          await expect(card).toContainText(filter.label);
        }
      }

      // Clicking the selected metric again must remove only the email filter.
      await button.click();

      await expect(page).not.toHaveURL(/[?&]emailStatus=/);
      await expect(button).toHaveAttribute("aria-pressed", "false");
      await expect(cards).toHaveCount(initialCount);
    }
  });

  test("email filter survives reload and combines with search and reset", async ({
    page,
  }) => {
    await page.goto("/automation");

    const cards = eventCards(page);
    const initialCount = await cards.count();
    expect(initialCount).toBeGreaterThan(0);

    const notTrackedButton = emailFilterButton(page, "Not tracked");
    const notTrackedCount = await readMetricCount(notTrackedButton);

    expect(notTrackedCount).toBeGreaterThan(0);

    await notTrackedButton.click();

    await expect(page).toHaveURL(/emailStatus=NOT_TRACKED/);
    await expect(cards).toHaveCount(notTrackedCount);

    const search = page.getByRole("searchbox", {
      name: "Search automation events",
    });

    await search.fill("moah");

    await expect(page).toHaveURL(/[?&]q=moah(?:&|$)/);
    await expect(page).toHaveURL(/emailStatus=NOT_TRACKED/);
    await expect(cards).toHaveCount(1);
    await expect(cards.first()).toContainText("moah");
    await expect(cards.first()).toContainText("Not tracked");

    await page.reload();

    await expect(page).toHaveURL(/emailStatus=NOT_TRACKED/);
    await expect(page).toHaveURL(/[?&]q=moah(?:&|$)/);
    await expect(search).toHaveValue("moah");
    await expect(cards).toHaveCount(1);
    await expect(cards.first()).toContainText("moah");

    await page.getByRole("button", { name: "Reset filters" }).click();

    await expect(page).not.toHaveURL(/[?&]emailStatus=/);
    await expect(page).not.toHaveURL(/[?&]q=/);
    await expect(cards).toHaveCount(initialCount);
  });

  test("email status combines with the Outbox event status filter", async ({
    page,
  }) => {
    await page.goto("/automation");

    const cards = eventCards(page);
    const notTrackedButton = emailFilterButton(page, "Not tracked");
    const notTrackedCount = await readMetricCount(notTrackedButton);

    await notTrackedButton.click();

    await expect(page).toHaveURL(/emailStatus=NOT_TRACKED/);
    await expect(cards).toHaveCount(notTrackedCount);

    const history = page.locator(
      'section[aria-label="Automation execution history"]',
    );

    await history.getByRole("button", { name: /Succeeded/ }).click();

    await expect(page).toHaveURL(/emailStatus=NOT_TRACKED/);
    await expect(page).toHaveURL(/status=SUCCEEDED/);
    await expect(cards).toHaveCount(notTrackedCount);

    for (const card of await cards.all()) {
      await expect(card).toContainText("Succeeded");
      await expect(card).toContainText("Not tracked");
    }
  });
});

test.describe("Automation Center - Archived lead visibility", () => {
  test("archived lead events can be shown, survive reload, and be hidden", async ({
    page,
  }) => {
    await page.goto("/automation");

    const cards = eventCards(page);
    const activeCount = await cards.count();

    expect(activeCount).toBeGreaterThan(0);

    const showArchivedButton = page.getByRole("button", {
      name: "Show archived leads",
      exact: true,
    });

    await expect(showArchivedButton).toHaveAttribute(
      "aria-pressed",
      "false",
    );

    await showArchivedButton.click();

    await expect(page).toHaveURL(
      /[?&]includeDeleted=true(?:&|$)/,
    );

    const hideArchivedButton = page.getByRole("button", {
      name: "Hide archived leads",
      exact: true,
    });

    await expect(hideArchivedButton).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await expect
      .poll(() => cards.count())
      .toBeGreaterThan(activeCount);

    const allEventsCount = await cards.count();

    await page.reload();

    await expect(page).toHaveURL(
      /[?&]includeDeleted=true(?:&|$)/,
    );

    await expect(hideArchivedButton).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await expect(cards).toHaveCount(allEventsCount);

    await hideArchivedButton.click();

    await expect(page).not.toHaveURL(/[?&]includeDeleted=/);

    await expect(showArchivedButton).toHaveAttribute(
      "aria-pressed",
      "false",
    );

    await expect(cards).toHaveCount(activeCount);
  });
});

test.describe("Automation Center - Event type and sorting", () => {
  test("sort direction reverses event order and event type filter narrows results", async ({
    page,
  }) => {
    await page.goto("/automation");

    const cards = eventCards(page);
    const initialCount = await cards.count();

    expect(initialCount).toBeGreaterThan(1);

    const readEventIds = async () =>
      cards.locator("span[title]").evaluateAll((elements) =>
        elements.map((element) => element.getAttribute("title") ?? ""),
      );

    const descendingIds = await readEventIds();

    expect(descendingIds).toHaveLength(initialCount);
    expect(new Set(descendingIds).size).toBe(initialCount);
    expect(descendingIds.every(Boolean)).toBe(true);

    await page
      .getByRole("button", {
        name: "Sort by created date ascending",
      })
      .click();

    await expect
      .poll(() => new URL(page.url()).searchParams.get("dir"))
      .toBe("asc");

    const ascendingIds = [...descendingIds].reverse();

    await expect.poll(readEventIds).toEqual(ascendingIds);

    await page.reload();

    await expect
      .poll(() => new URL(page.url()).searchParams.get("dir"))
      .toBe("asc");

    await expect.poll(readEventIds).toEqual(ascendingIds);

    await page
      .getByRole("button", {
        name: "Sort by created date descending",
      })
      .click();

    await expect
      .poll(() => new URL(page.url()).searchParams.get("dir"))
      .toBe("desc");

    await expect.poll(readEventIds).toEqual(descendingIds);

    const eventTypeSelect = page.getByRole("combobox", {
      name: "Filter by event type",
    });

    const firstEventTypeOption = eventTypeSelect.locator("option").nth(1);
    const eventTypeValue = await firstEventTypeOption.getAttribute("value");
    const eventTypeLabel =
      (await firstEventTypeOption.textContent())?.trim() ?? "";

    expect(eventTypeValue).toBeTruthy();
    expect(eventTypeLabel).not.toBe("");

    await eventTypeSelect.selectOption(eventTypeValue!);

    await expect
      .poll(() => new URL(page.url()).searchParams.get("eventType"))
      .toBe(eventTypeValue);

    await expect
      .poll(() => new URL(page.url()).searchParams.get("dir"))
      .toBe("desc");

    await expect.poll(() => cards.count()).toBeGreaterThan(0);

    for (const card of await cards.all()) {
      await expect(card.locator("h3")).toHaveText(eventTypeLabel);
    }
  });
});

test.describe("Automation Center - UUID search", () => {
  test("search by an exact Outbox event UUID returns its matching event", async ({
    page,
  }) => {
    await page.goto("/automation");

    const cards = eventCards(page);

    await expect(cards.first()).toBeVisible();

    const firstCard = cards.first();
    const eventId = await firstCard
      .locator("span[title]")
      .getAttribute("title");

    expect(eventId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );

    const search = page.getByRole("searchbox", {
      name: "Search automation events",
    });

    await search.fill(eventId!);

    await expect(page).toHaveURL(
      new RegExp(`[?&]q=${eventId}(?:&|$)`),
    );

    await expect(cards).toHaveCount(1);
    await expect(
      cards.first().locator("span[title]"),
    ).toHaveAttribute("title", eventId!);

    await page.reload();

    await expect(search).toHaveValue(eventId!);
    await expect(cards).toHaveCount(1);
    await expect(
      cards.first().locator("span[title]"),
    ).toHaveAttribute("title", eventId!);
  });
});
