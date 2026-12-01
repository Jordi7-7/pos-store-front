import React from 'react';
import { ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

interface CategoryFilterProps {
  categories: Array<{ id: string; name: string }>;
  selected: string[];
  onChange: (ids: string[]) => void;
}

/** Elegir una o varias categorías; ninguna marcada = todas. */
export const CategoryFilter: React.FC<CategoryFilterProps> = ({ categories, selected, onChange }) => {
  const label =
    selected.length === 0 ? 'Todas las categorías' : selected.length === 1 ? (categories.find((category) => category.id === selected[0])?.name ?? '1 categoría') : `${selected.length} categorías`;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="outline" id="stock-photos-categories">
            {label}
            <ChevronDown />
          </Button>
        }
      />
      <DropdownMenuContent align="start" className="max-h-72 w-60">
        {categories.length === 0 && <DropdownMenuItem disabled>No hay categorías</DropdownMenuItem>}
        {categories.map((category) => (
          <DropdownMenuCheckboxItem
            key={category.id}
            checked={selected.includes(category.id)}
            onCheckedChange={(checked) => onChange(checked ? [...selected, category.id] : selected.filter((id) => id !== category.id))}
          >
            {category.name}
          </DropdownMenuCheckboxItem>
        ))}
        {selected.length > 0 && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => onChange([])}>Ver todas</DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
