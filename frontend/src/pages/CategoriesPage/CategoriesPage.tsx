import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Plus, ChevronRight, ChevronDown, Pencil, Trash2 } from 'lucide-react'
import { AgGridReact } from 'ag-grid-react'
import type { CustomCellRendererProps } from 'ag-grid-react'
import {
  AllCommunityModule,
  ModuleRegistry,
  themeQuartz,
  type ColDef,
  type GetRowIdParams,
  type IsFullWidthRowParams,
  type RowClassParams,
  type RowHeightParams,
} from 'ag-grid-community'
import { Button } from '@/components/ui/Button/Button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card/Card'
import { Tabs, TabsList, TabsTrigger, TabsPanel } from '@/components/ui/Tabs/Tabs'
import { CategoryModal } from '@/components/categories/CategoryModal/CategoryModal'
import { SubcategoryModal } from '@/components/categories/SubcategoryModal/SubcategoryModal'
import { BrandModal } from '@/components/categories/BrandModal/BrandModal'
import { LocationModal } from '@/components/categories/LocationModal/LocationModal'
import { DeleteConfirmationModal } from '@/components/ui/DeleteConfirmationModal/DeleteConfirmationModal'
import {
  useCategories,
  useBrands,
  useLocations,
  useDeleteCategory,
  useDeleteSubcategory,
  useDeleteBrand,
  useDeleteLocation,
  type CategoryDto,
  type SubcategoryDto,
  type BrandDto,
  type LocationDto,
} from '@/api/reference'
import './CategoriesPage.scss'

ModuleRegistry.registerModules([AllCommunityModule])

const agTheme = themeQuartz.withParams({
  backgroundColor: 'oklch(1 0 0)',
  foregroundColor: '#1c1c1c',
  headerTextColor: '#4e4e4e',
  borderColor: 'rgba(0, 0, 0, 0.3)',
  headerBackgroundColor: 'oklch(1 0 0)',
  rowHoverColor: 'oklch(0.97 0 0)',
  accentColor: 'oklch(0.43 0.12 142)',
  chromeBackgroundColor: 'oklch(1 0 0)',
  fontFamily: 'Inter Variable, Inter, sans-serif',
  fontSize: 12,
  rowHeight: 34,
  headerHeight: 42,
})

// Inner grid row/header height (slightly compact)
const DETAIL_ROW_HEIGHT = 40
const DETAIL_HEADER_HEIGHT = 36
const DETAIL_PADDING = 16 // top + bottom margin inside the full-width row

type CategoryRow = { rowType: 'category'; id: string; name: string; icon: string | null; subcategoryCount: number; expanded: boolean }
type DetailRow   = { rowType: 'detail'; parentId: string; subcategories: SubcategoryDto[] }
type CategoryGridRow = CategoryRow | DetailRow

type DeleteTarget =
  | { kind: 'category'; id: string; name: string }
  | { kind: 'subcategory'; id: string; name: string }
  | { kind: 'brand'; id: string; name: string }
  | { kind: 'location'; id: string; name: string }

type SubcategoryRow = SubcategoryDto & { parentId: string; parentName: string }

interface GridContext {
  onEditSubcategory: (sub: SubcategoryDto, categoryId: string) => void
  onDeleteSubcategory: (id: string, name: string) => void
}

// Defined at module scope so AG Grid gets a stable component reference
function SubcategoryDetailRenderer({ data, context, node, api }: CustomCellRendererProps<CategoryGridRow, GridContext>) {
  const detail = data as DetailRow
  const ctx = context as GridContext
  const wrapperRef = useRef<HTMLDivElement>(null)

  // Dynamically size the outer full-width row to match the inner grid's rendered height.
  // node/api here are the OUTER grid's — setRowHeight + onRowHeightChanged cause it to reflow.
  useEffect(() => {
    const el = wrapperRef.current
    if (!el) return
    const observer = new ResizeObserver(() => {
      if (!wrapperRef.current) return
      // offsetHeight = border-box height of the wrapper (excludes its margin).
      // The wrapper has margin: 8px 20px, so add 16px for top + bottom.
      const height = wrapperRef.current.offsetHeight + 16
      if (height !== node.rowHeight) {
        node.setRowHeight(height)
        api.onRowHeightChanged()
      }
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [node, api])

  const colDefs = useMemo<ColDef<SubcategoryDto>[]>(() => [
    {
      headerName: 'Name',
      flex: 1,
      minWidth: 180,
      valueGetter: ({ data }: { data: SubcategoryDto | undefined }) => data?.name ?? '',
      cellRenderer: ({ data: sub }: { data: SubcategoryDto | undefined }) => {
        if (!sub) return null
        return (
          <div className="categories-page__name-cell">
            {sub.icon && <span className="categories-page__icon">{sub.icon}</span>}
            <span>{sub.name}</span>
          </div>
        )
      },
    },
    {
      headerName: 'Actions',
      width: 100,
      sortable: false,
      filter: false,
      resizable: false,
      cellRenderer: ({ data: sub }: { data: SubcategoryDto | undefined }) => {
        if (!sub) return null
        return (
          <div className="categories-page__actions-cell">
            <button
              className="categories-page__action-btn"
              onClick={() => ctx.onEditSubcategory(sub, detail.parentId)}
              aria-label="Edit"
            >
              <Pencil size={13} />
            </button>
            <button
              className="categories-page__action-btn categories-page__action-btn--destructive"
              onClick={() => ctx.onDeleteSubcategory(sub.id, sub.name)}
              aria-label="Delete"
            >
              <Trash2 size={13} />
            </button>
          </div>
        )
      },
    },
  ], [ctx, detail.parentId])

  return (
    <Card ref={wrapperRef} className="categories-page__detail-grid">
      <AgGridReact<SubcategoryDto>
        rowData={detail.subcategories}
        columnDefs={colDefs}
        theme={agTheme}
        domLayout="autoHeight"
        rowHeight={DETAIL_ROW_HEIGHT}
        headerHeight={DETAIL_HEADER_HEIGHT}
        defaultColDef={{ sortable: false, filter: false, resizable: false, suppressHeaderFilterButton: true }}
      />
    </Card>
  )
}

export function CategoriesPage() {
  const { data: categories, isLoading: categoriesLoading } = useCategories()
  const { data: brands, isLoading: brandsLoading } = useBrands()
  const { data: locations, isLoading: locationsLoading } = useLocations()

  const { mutate: deleteCategory } = useDeleteCategory()
  const { mutate: deleteSubcategory } = useDeleteSubcategory()
  const { mutate: deleteBrand } = useDeleteBrand()
  const { mutate: deleteLocation } = useDeleteLocation()

  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set())

  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null)

  // Add modal state
  const [addCategoryOpen, setAddCategoryOpen] = useState(false)
  const [addSubcategoryOpen, setAddSubcategoryOpen] = useState(false)
  const [addBrandOpen, setAddBrandOpen] = useState(false)
  const [addLocationOpen, setAddLocationOpen] = useState(false)

  // Edit modal state
  const [editCategory, setEditCategory] = useState<CategoryDto | null>(null)
  const [editSubcategoryFromCatGrid, setEditSubcategoryFromCatGrid] = useState<(SubcategoryDto & { categoryId: string }) | null>(null)
  const [editSubcategory, setEditSubcategory] = useState<(SubcategoryDto & { categoryId: string }) | null>(null)
  const [editBrand, setEditBrand] = useState<BrandDto | null>(null)
  const [editLocation, setEditLocation] = useState<LocationDto | null>(null)

  // Categories grid rows: category row + optional full-width detail row when expanded
  const categoryRows = useMemo<CategoryGridRow[]>(() => {
    if (!categories) return []
    const sorted = [...categories].sort((a, b) => a.name.localeCompare(b.name))
    const rows: CategoryGridRow[] = []
    for (const cat of sorted) {
      rows.push({
        rowType: 'category',
        id: cat.id,
        name: cat.name,
        icon: cat.icon,
        subcategoryCount: cat.subcategories.length,
        expanded: expandedIds.has(cat.id),
      })
      if (expandedIds.has(cat.id)) {
        rows.push({
          rowType: 'detail',
          parentId: cat.id,
          subcategories: [...cat.subcategories].sort((a, b) => a.name.localeCompare(b.name)),
        })
      }
    }
    return rows
  }, [categories, expandedIds])

  // Flat subcategory list for the Subcategories tab
  const subcategoryRows = useMemo<SubcategoryRow[]>(() => {
    if (!categories) return []
    return categories.flatMap(cat =>
      cat.subcategories.map(sub => ({ ...sub, parentId: cat.id, parentName: cat.name }))
    )
  }, [categories])

  const toggleCategory = useCallback((id: string) => {
    setExpandedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const handleEditCategoryRow = useCallback((row: CategoryRow) => {
    const fullCat = categories?.find(c => c.id === row.id)
    if (fullCat) setEditCategory(fullCat)
  }, [categories])

  const handleDeleteCategoryRow = useCallback((row: CategoryRow) => {
    setDeleteTarget({ kind: 'category', id: row.id, name: row.name })
  }, [])

  // Passed via grid context to SubcategoryDetailRenderer
  const gridContext = useMemo<GridContext>(() => ({
    onEditSubcategory: (sub, categoryId) => {
      setEditSubcategoryFromCatGrid({ ...sub, categoryId })
    },
    onDeleteSubcategory: (id, name) => setDeleteTarget({ kind: 'subcategory', id, name }),
  }), [])

  const handleEditSubcategoryRow = useCallback((row: SubcategoryRow) => {
    setEditSubcategory({ id: row.id, name: row.name, icon: row.icon, excludeFromAnalytics: row.excludeFromAnalytics, categoryId: row.parentId })
  }, [])

  // Column defs for the outer categories grid (category rows only; detail rows are full-width)
  const categoryColDefs = useMemo<ColDef<CategoryGridRow>[]>(() => [
    {
      headerName: 'Name',
      flex: 1,
      minWidth: 200,
      sortable: false,
      filter: false,
      // Include `expanded` in the tracked value so AG Grid's change detection
      // refreshes this cell when the category is toggled open/closed.
      valueGetter: ({ data }: { data: CategoryGridRow | undefined }) =>
        data?.rowType === 'category' ? `${data.name}:${data.expanded}` : '',
      cellRenderer: ({ data }: { data: CategoryGridRow | undefined }) => {
        if (!data || data.rowType !== 'category') return null
        const Icon = data.expanded ? ChevronDown : ChevronRight
        return (
          <div className="categories-page__name-cell">
            <button
              className="categories-page__expand-btn"
              onClick={() => toggleCategory(data.id)}
              aria-label={data.expanded ? 'Collapse' : 'Expand'}
            >
              <Icon size={14} />
            </button>
            {data.icon && <span className="categories-page__icon">{data.icon}</span>}
            <span>{data.name}</span>
          </div>
        )
      },
    },
    {
      headerName: 'Subcategories',
      width: 160,
      sortable: false,
      filter: false,
      valueGetter: ({ data }: { data: CategoryGridRow | undefined }) => {
        if (!data || data.rowType !== 'category') return null
        return data.subcategoryCount
      },
      valueFormatter: ({ value }: { value: number | null }) =>
        value === null ? '' : `${value} subcategor${value === 1 ? 'y' : 'ies'}`,
    },
    {
      headerName: 'Actions',
      width: 100,
      sortable: false,
      filter: false,
      resizable: false,
      cellRenderer: ({ data }: { data: CategoryGridRow | undefined }) => {
        if (!data || data.rowType !== 'category') return null
        return (
          <div className="categories-page__actions-cell">
            <button
              className="categories-page__action-btn"
              onClick={() => handleEditCategoryRow(data)}
              aria-label="Edit"
            >
              <Pencil size={13} />
            </button>
            <button
              className="categories-page__action-btn categories-page__action-btn--destructive"
              onClick={() => handleDeleteCategoryRow(data)}
              aria-label="Delete"
            >
              <Trash2 size={13} />
            </button>
          </div>
        )
      },
    },
  ], [handleEditCategoryRow, handleDeleteCategoryRow, toggleCategory])

  // Column defs for Subcategories tab
  const subcategoryColDefs = useMemo<ColDef<SubcategoryRow>[]>(() => [
    {
      headerName: 'Name',
      flex: 1,
      minWidth: 180,
      sort: 'asc',
      valueGetter: ({ data }: { data: SubcategoryRow | undefined }) => data?.name ?? '',
      cellRenderer: ({ data: sub }: { data: SubcategoryRow | undefined }) => {
        if (!sub) return null
        return (
          <div className="categories-page__name-cell">
            {sub.icon && <span className="categories-page__icon">{sub.icon}</span>}
            <span>{sub.name}</span>
          </div>
        )
      },
    },
    {
      headerName: 'Category',
      width: 200,
      valueGetter: ({ data }: { data: SubcategoryRow | undefined }) => data?.parentName ?? '',
      cellRenderer: ({ data: sub }: { data: SubcategoryRow | undefined }) => {
        if (!sub) return null
        const cat = categories?.find(c => c.id === sub.parentId)
        return (
          <div className="categories-page__name-cell">
            {cat?.icon && <span className="categories-page__icon">{cat.icon}</span>}
            <span>{sub.parentName}</span>
          </div>
        )
      },
    },
    {
      headerName: 'Actions',
      width: 100,
      sortable: false,
      filter: false,
      resizable: false,
      cellRenderer: ({ data }: { data: SubcategoryRow | undefined }) => {
        if (!data) return null
        return (
          <div className="categories-page__actions-cell">
            <button className="categories-page__action-btn" onClick={() => handleEditSubcategoryRow(data)} aria-label="Edit">
              <Pencil size={13} />
            </button>
            <button className="categories-page__action-btn categories-page__action-btn--destructive" onClick={() => setDeleteTarget({ kind: 'subcategory', id: data.id, name: data.name })} aria-label="Delete">
              <Trash2 size={13} />
            </button>
          </div>
        )
      },
    },
  ], [handleEditSubcategoryRow, categories])

  // Column defs for Locations tab
  const locationColDefs = useMemo<ColDef<LocationDto>[]>(() => [
    { field: 'name', headerName: 'Name', flex: 1, minWidth: 180, sort: 'asc' },
    { field: 'address', headerName: 'Address', flex: 2, minWidth: 200,
      valueFormatter: ({ value }: { value: string | null }) => value ?? '—' },
    {
      headerName: 'Actions',
      width: 100,
      sortable: false,
      filter: false,
      resizable: false,
      cellRenderer: ({ data }: { data: LocationDto | undefined }) => {
        if (!data) return null
        return (
          <div className="categories-page__actions-cell">
            <button className="categories-page__action-btn" onClick={() => setEditLocation(data)} aria-label="Edit">
              <Pencil size={13} />
            </button>
            <button className="categories-page__action-btn categories-page__action-btn--destructive" onClick={() => setDeleteTarget({ kind: 'location', id: data.id, name: data.name })} aria-label="Delete">
              <Trash2 size={13} />
            </button>
          </div>
        )
      },
    },
  ], [])

  // Column defs for Brands tab
  const brandColDefs = useMemo<ColDef<BrandDto>[]>(() => [
    { field: 'name', headerName: 'Name', flex: 1, minWidth: 180, sort: 'asc' },
    {
      field: 'categoryId',
      headerName: 'Category',
      width: 180,
      valueFormatter: ({ value }: { value: string | null }) =>
        value ? (categories?.find(c => c.id === value)?.name ?? '—') : '—',
    },
    {
      headerName: 'Actions',
      width: 100,
      sortable: false,
      filter: false,
      resizable: false,
      cellRenderer: ({ data }: { data: BrandDto | undefined }) => {
        if (!data) return null
        return (
          <div className="categories-page__actions-cell">
            <button className="categories-page__action-btn" onClick={() => setEditBrand(data)} aria-label="Edit">
              <Pencil size={13} />
            </button>
            <button className="categories-page__action-btn categories-page__action-btn--destructive" onClick={() => setDeleteTarget({ kind: 'brand', id: data.id, name: data.name })} aria-label="Delete">
              <Trash2 size={13} />
            </button>
          </div>
        )
      },
    },
  ], [categories])

  const getCategoryRowId = useCallback(
    ({ data }: GetRowIdParams<CategoryGridRow>) =>
      data.rowType === 'category' ? `cat-${data.id}` : `detail-${data.parentId}`,
    [],
  )

  const isFullWidthRow = useCallback(
    ({ rowNode }: IsFullWidthRowParams<CategoryGridRow>) => rowNode.data?.rowType === 'detail',
    [],
  )

  const getCategoryRowClass = useCallback(
    ({ data }: RowClassParams<CategoryGridRow>) =>
      !data || data.rowType !== 'category' ? undefined : 'categories-page__row--category',
    [],
  )

  // Initial height estimate for detail rows — ResizeObserver in SubcategoryDetailRenderer
  // corrects this to the true rendered height after the inner grid mounts.
  const getRowHeight = useCallback(
    ({ data }: RowHeightParams<CategoryGridRow>) => {
      if (!data || data.rowType !== 'detail') return undefined
      return DETAIL_HEADER_HEIGHT + data.subcategories.length * DETAIL_ROW_HEIGHT + DETAIL_PADDING
    },
    [],
  )

  const defaultColDef = useMemo(() => ({
    sortable: true,
    resizable: true,
    filter: false,
    suppressHeaderFilterButton: true,
  }), [])

  return (
    <div className="categories-page">
      <div className="categories-page__background" aria-hidden="true" />

      <Tabs defaultValue="categories">
        <div className="categories-page__header">
          <div className="categories-page__header-top">
            <h1 className="categories-page__title">Categories & Brands</h1>
            <div className="categories-page__actions">
              <Button variant="outline" size="sm" onClick={() => setAddCategoryOpen(true)}>
                <Plus size={14} />
                Add Category
              </Button>
              <Button variant="outline" size="sm" onClick={() => setAddSubcategoryOpen(true)}>
                <Plus size={14} />
                Add Subcategory
              </Button>
              <Button variant="outline" size="sm" onClick={() => setAddBrandOpen(true)}>
                <Plus size={14} />
                Add Brand
              </Button>
              <Button variant="outline" size="sm" onClick={() => setAddLocationOpen(true)}>
                <Plus size={14} />
                Add Location
              </Button>
            </div>
          </div>
          <TabsList variant="line">
            <TabsTrigger value="categories">Categories</TabsTrigger>
            <TabsTrigger value="subcategories">Subcategories</TabsTrigger>
            <TabsTrigger value="brands">Brands</TabsTrigger>
            <TabsTrigger value="locations">Locations</TabsTrigger>
          </TabsList>
        </div>

        <TabsPanel value="categories">
          <Card className="categories-page__grid">
            <CardHeader>
              <CardTitle>Categories</CardTitle>
            </CardHeader>
            <CardContent>
              <AgGridReact<CategoryGridRow>
                rowData={categoryRows}
                columnDefs={categoryColDefs}
                animateRows={false}
                defaultColDef={defaultColDef}
                theme={agTheme}
                domLayout="autoHeight"
                loading={categoriesLoading}
                getRowId={getCategoryRowId}
                getRowClass={getCategoryRowClass}
                getRowHeight={getRowHeight}
                isFullWidthRow={isFullWidthRow}
                fullWidthCellRenderer={SubcategoryDetailRenderer}
                context={gridContext}
              />
            </CardContent>
          </Card>
        </TabsPanel>

        <TabsPanel value="subcategories">
          <Card className="categories-page__grid">
            <CardHeader>
              <CardTitle>Subcategories</CardTitle>
            </CardHeader>
            <CardContent>
              <AgGridReact<SubcategoryRow>
                rowData={subcategoryRows}
                columnDefs={subcategoryColDefs}
                defaultColDef={defaultColDef}
                theme={agTheme}
                domLayout="autoHeight"
                loading={categoriesLoading}
              />
            </CardContent>
          </Card>
        </TabsPanel>

        <TabsPanel value="brands">
          <Card className="categories-page__grid">
            <CardHeader>
              <CardTitle>Brands</CardTitle>
            </CardHeader>
            <CardContent>
              <AgGridReact<BrandDto>
                rowData={brands ?? []}
                columnDefs={brandColDefs}
                defaultColDef={defaultColDef}
                theme={agTheme}
                domLayout="autoHeight"
                loading={brandsLoading}
              />
            </CardContent>
          </Card>
        </TabsPanel>

        <TabsPanel value="locations">
          <Card className="categories-page__grid">
            <CardHeader>
              <CardTitle>Locations</CardTitle>
            </CardHeader>
            <CardContent>
              <AgGridReact<LocationDto>
                rowData={locations ?? []}
                columnDefs={locationColDefs}
                defaultColDef={defaultColDef}
                theme={agTheme}
                domLayout="autoHeight"
                loading={locationsLoading}
              />
            </CardContent>
          </Card>
        </TabsPanel>
      </Tabs>

      {/* Add modals */}
      <CategoryModal open={addCategoryOpen} onOpenChange={setAddCategoryOpen} />
      <SubcategoryModal open={addSubcategoryOpen} onOpenChange={setAddSubcategoryOpen} />
      <BrandModal open={addBrandOpen} onOpenChange={setAddBrandOpen} />
      <LocationModal open={addLocationOpen} onOpenChange={setAddLocationOpen} />

      {/* Edit modals — key forces remount (fresh useState) when the target changes */}
      <CategoryModal
        key={editCategory?.id ?? 'edit-cat'}
        open={editCategory !== null}
        onOpenChange={(open) => { if (!open) setEditCategory(null) }}
        initialData={editCategory ?? undefined}
      />
      <SubcategoryModal
        key={editSubcategoryFromCatGrid?.id ?? 'edit-sub-cat'}
        open={editSubcategoryFromCatGrid !== null}
        onOpenChange={(open) => { if (!open) setEditSubcategoryFromCatGrid(null) }}
        initialData={editSubcategoryFromCatGrid ?? undefined}
      />
      <SubcategoryModal
        key={editSubcategory ? `edit-sub-${editSubcategory.id}` : 'edit-sub'}
        open={editSubcategory !== null}
        onOpenChange={(open) => { if (!open) setEditSubcategory(null) }}
        initialData={editSubcategory ?? undefined}
      />
      <BrandModal
        key={editBrand?.id ?? 'edit-brand'}
        open={editBrand !== null}
        onOpenChange={(open) => { if (!open) setEditBrand(null) }}
        initialData={editBrand ?? undefined}
      />
      <LocationModal
        key={editLocation?.id ?? 'edit-location'}
        open={editLocation !== null}
        onOpenChange={(open) => { if (!open) setEditLocation(null) }}
        initialData={editLocation ?? undefined}
      />
      <DeleteConfirmationModal
        open={deleteTarget !== null}
        onOpenChange={(open) => { if (!open) setDeleteTarget(null) }}
        itemLabel={deleteTarget?.name ?? ''}
        entityLabel={
          deleteTarget?.kind === 'category' ? 'categories' :
          deleteTarget?.kind === 'subcategory' ? 'subcategories' :
          deleteTarget?.kind === 'location' ? 'locations' :
          'brands'
        }
        onConfirm={() => {
          if (!deleteTarget) return
          if (deleteTarget.kind === 'category') deleteCategory(deleteTarget.id)
          else if (deleteTarget.kind === 'subcategory') deleteSubcategory(deleteTarget.id)
          else if (deleteTarget.kind === 'location') deleteLocation(deleteTarget.id)
          else deleteBrand(deleteTarget.id)
          setDeleteTarget(null)
        }}
      />
    </div>
  )
}
