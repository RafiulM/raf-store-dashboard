type CsvSale = {
  saleDate: string;
  channelName: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
};

type CsvChannel = { name: string; count: number; total: number };

export type CsvReport = {
  count: number;
  total: number;
  average: number;
  perChannel: CsvChannel[];
  rows: CsvSale[];
};

export function csvCell(value: string | number) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

export function buildSalesReportCsv(report: CsvReport) {
  const lines: string[] = [];
  lines.push(
    ["Tanggal", "Channel", "Produk", "Jumlah", "Harga satuan", "Total"]
      .map(csvCell)
      .join(","),
  );
  for (const row of report.rows) {
    lines.push(
      [
        row.saleDate,
        row.channelName,
        row.productName,
        row.quantity,
        row.unitPrice,
        row.totalAmount,
      ]
        .map(csvCell)
        .join(","),
    );
  }
  lines.push("");
  lines.push([csvCell("Rekap per channel")].join(","));
  lines.push(
    ["Channel", "Jumlah transaksi", "Total omzet", "Rata-rata"]
      .map(csvCell)
      .join(","),
  );
  for (const channel of report.perChannel) {
    lines.push(
      [
        channel.name,
        channel.count,
        Math.round(channel.total),
        Math.round(channel.count ? channel.total / channel.count : 0),
      ]
        .map(csvCell)
        .join(","),
    );
  }
  lines.push(
    ["Total", report.count, Math.round(report.total), Math.round(report.average)]
      .map(csvCell)
      .join(","),
  );
  return `\uFEFF${lines.join("\r\n")}`;
}
