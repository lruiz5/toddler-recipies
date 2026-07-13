import { NUTRIENT_DEFS, NUTRIENT_KEYS, type NutrientMap } from "@/lib/nutrition/types";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function formatAmount(value: number): string {
  if (value >= 100) return Math.round(value).toString();
  if (value >= 10) return value.toFixed(1).replace(/\.0$/, "");
  return value.toFixed(2).replace(/\.?0+$/, "");
}

export function NutritionFacts({
  nutrients,
  caption = "Per serving",
}: {
  nutrients: NutrientMap;
  caption?: string;
}) {
  const rows = NUTRIENT_KEYS.filter((k) => nutrients[k] != null);

  if (rows.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No nutrition data available.
      </p>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Nutrient</TableHead>
          <TableHead className="text-right">{caption}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((key) => (
          <TableRow key={key}>
            <TableCell>{NUTRIENT_DEFS[key].label}</TableCell>
            <TableCell className="text-right tabular-nums">
              {formatAmount(nutrients[key]!)} {NUTRIENT_DEFS[key].unit}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
