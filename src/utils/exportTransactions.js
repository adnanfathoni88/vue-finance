const HEADERS = ["Date", "Type", "Category", "Nominal", "Description"];

export const EXCEL_COLUMNS = [
  { width: 14 }, // Date
  { width: 12 }, // Type
  { width: 22 }, // Category
  { width: 18 }, // Nominal
  { width: 40 }, // Description
];

export function formatExportDate(dateString) {
  if (!dateString) return "";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return String(dateString);
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

export function formatExportType(type) {
  if (type === "income") return "Income";
  if (type === "outcome") return "Outcome";
  return type ? String(type) : "";
}

export function computeTransactionSummary(transactions) {
  let totalIncome = 0;
  let totalOutcome = 0;

  for (const tx of transactions) {
    const amount = Number(tx.nominal) || 0;
    if (tx.type === "income") {
      totalIncome += amount;
    } else if (tx.type === "outcome") {
      totalOutcome += amount;
    }
  }

  return {
    totalIncome,
    totalOutcome,
    netBalance: totalIncome - totalOutcome,
  };
}

function sanitizeFilenameSegment(value) {
  return String(value)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function buildExportFilename(filters = {}, extension = "csv") {
  const parts = ["transactions"];

  if (filters.selectedDate) {
    parts.push(sanitizeFilenameSegment(filters.selectedDate));
  } else if (filters.selectedMonth) {
    parts.push(sanitizeFilenameSegment(filters.selectedMonth));
  } else {
    parts.push("all");
  }

  if (filters.selectedType) {
    parts.push(sanitizeFilenameSegment(filters.selectedType));
  }

  const cleanExt = sanitizeFilenameSegment(extension) || "csv";
  return `${parts.filter(Boolean).join("-")}.${cleanExt}`;
}

function escapeCsvCell(value, { isNumeric = false } = {}) {
  if (value === null || value === undefined) return "";
  let str = String(value);

  // Mitigate CSV formula injection on text cells
  if (!isNumeric && /^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }

  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvContent(transactions) {
  const { totalIncome, totalOutcome, netBalance } =
    computeTransactionSummary(transactions);

  const lines = [HEADERS.map((h) => escapeCsvCell(h)).join(",")];

  for (const tx of transactions) {
    const row = [
      escapeCsvCell(formatExportDate(tx.date)),
      escapeCsvCell(formatExportType(tx.type)),
      escapeCsvCell(tx.category_name ?? ""),
      escapeCsvCell(Number(tx.nominal) || 0, { isNumeric: true }),
      escapeCsvCell(tx.description ?? ""),
    ];
    lines.push(row.join(","));
  }

  // Blank separator + summary rows
  lines.push("");
  lines.push(
    [
      escapeCsvCell("Total Income"),
      "",
      "",
      escapeCsvCell(totalIncome, { isNumeric: true }),
      "",
    ].join(",")
  );
  lines.push(
    [
      escapeCsvCell("Total Outcome"),
      "",
      "",
      escapeCsvCell(totalOutcome, { isNumeric: true }),
      "",
    ].join(",")
  );
  lines.push(
    [
      escapeCsvCell("Net Balance"),
      "",
      "",
      escapeCsvCell(netBalance, { isNumeric: true }),
      "",
    ].join(",")
  );

  // UTF-8 BOM for Microsoft Excel compatibility
  return `\uFEFF${lines.join("\r\n")}`;
}

export function exportTransactionsToCsv(transactions, filters = {}) {
  const csvContent = buildCsvContent(transactions);
  const fileName = buildExportFilename(filters, "csv");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function buildExcelSheetData(transactions) {
  const { totalIncome, totalOutcome, netBalance } =
    computeTransactionSummary(transactions);

  const headerRow = HEADERS.map((title, idx) => ({
    value: title,
    type: String,
    fontWeight: "bold",
    backgroundColor: "#E5E7EB",
    align: idx === 3 ? "right" : "left",
  }));

  const dataRows = transactions.map((tx) => [
    { value: formatExportDate(tx.date), type: String },
    { value: formatExportType(tx.type), type: String },
    { value: tx.category_name ?? "", type: String },
    {
      value: Number(tx.nominal) || 0,
      type: Number,
      format: "#,##0",
      align: "right",
    },
    { value: tx.description ?? "", type: String },
  ]);

  const summaryRows = [
    [],
    [
      { value: "Total Income", type: String, fontWeight: "bold" },
      null,
      null,
      {
        value: totalIncome,
        type: Number,
        format: "#,##0",
        fontWeight: "bold",
        align: "right",
      },
      null,
    ],
    [
      { value: "Total Outcome", type: String, fontWeight: "bold" },
      null,
      null,
      {
        value: totalOutcome,
        type: Number,
        format: "#,##0",
        fontWeight: "bold",
        align: "right",
      },
      null,
    ],
    [
      { value: "Net Balance", type: String, fontWeight: "bold" },
      null,
      null,
      {
        value: netBalance,
        type: Number,
        format: "#,##0",
        fontWeight: "bold",
        align: "right",
      },
      null,
    ],
  ];

  return [headerRow, ...dataRows, ...summaryRows];
}

export async function exportTransactionsToExcel(transactions, filters = {}) {
  const { default: writeXlsxFile } = await import("write-excel-file/browser");
  const sheetData = buildExcelSheetData(transactions);
  const fileName = buildExportFilename(filters, "xlsx");

  await writeXlsxFile(sheetData, {
    columns: EXCEL_COLUMNS,
    sheet: "Transactions",
  }).toFile(fileName);
}
