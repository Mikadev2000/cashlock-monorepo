import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/Button/Button'
import { Separator } from '@/components/ui/Separator/Separator'
import { Tabs, TabsList, TabsTrigger, TabsPanel } from '@/components/ui/Tabs/Tabs'
import { CategoryModal } from '@/components/categories/CategoryModal/CategoryModal'
import { SubcategoryModal } from '@/components/categories/SubcategoryModal/SubcategoryModal'
import { BrandModal } from '@/components/categories/BrandModal/BrandModal'
import './CategoriesPage.scss'

export function CategoriesPage() {
  const [addCategoryOpen, setAddCategoryOpen] = useState(false)
  const [addSubcategoryOpen, setAddSubcategoryOpen] = useState(false)
  const [addBrandOpen, setAddBrandOpen] = useState(false)

  return (
    <div className="categories-page">
      <div className="categories-page__header">
        <div className="categories-page__header-top">
          <h1 className="categories-page__title">Categories & Brands</h1>
          <div className="categories-page__actions">
            <Button size="sm" onClick={() => setAddCategoryOpen(true)}>
              <Plus size={14} />
              Add Category
            </Button>
            <Button size="sm" onClick={() => setAddSubcategoryOpen(true)}>
              <Plus size={14} />
              Add Subcategory
            </Button>
            <Button size="sm" onClick={() => setAddBrandOpen(true)}>
              <Plus size={14} />
              Add Brand
            </Button>
          </div>
        </div>
      </div>

      <Tabs defaultValue="categories">
        <TabsList>
          <TabsTrigger value="categories">Categories</TabsTrigger>
          <TabsTrigger value="subcategories">Subcategories</TabsTrigger>
          <TabsTrigger value="brands">Brands</TabsTrigger>
        </TabsList>

        <Separator className="categories-page__divider" />

        <TabsPanel value="categories">
          <div className="categories-page__placeholder">Categories coming soon</div>
        </TabsPanel>

        <TabsPanel value="subcategories">
          <div className="categories-page__placeholder">Subcategories coming soon</div>
        </TabsPanel>

        <TabsPanel value="brands">
          <div className="categories-page__placeholder">Brands coming soon</div>
        </TabsPanel>
      </Tabs>

      <CategoryModal open={addCategoryOpen} onOpenChange={setAddCategoryOpen} />
      <SubcategoryModal open={addSubcategoryOpen} onOpenChange={setAddSubcategoryOpen} />
      <BrandModal open={addBrandOpen} onOpenChange={setAddBrandOpen} />
    </div>
  )
}
