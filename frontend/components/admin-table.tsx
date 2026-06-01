import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export function AdminTable<T extends Record<string, unknown>>({ rows, columns }: { rows: T[]; columns: { key: keyof T; label: string }[] }) {
  return (
    <div className="overflow-x-auto rounded-lg border bg-card/70 shadow-[0_0_26px_rgba(0,0,0,0.18)]">
      <Table>
        <TableHeader>
          <TableRow>
            {columns.map((column) => <TableHead key={String(column.key)}>{column.label}</TableHead>)}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length ? rows.map((row, index) => (
            <TableRow key={String(row.id ?? index)}>
              {columns.map((column) => <TableCell key={String(column.key)}>{String(row[column.key] ?? "")}</TableCell>)}
            </TableRow>
          )) : (
            <TableRow>
              <TableCell colSpan={columns.length} className="text-center text-muted-foreground">No records found.</TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
