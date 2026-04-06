import { useState } from 'react'
import { Button } from '@/components/ui/Button/Button'
import { Separator } from '@/components/ui/Separator/Separator'
import { Tabs, TabsList, TabsTrigger, TabsPanel } from '@/components/ui/Tabs/Tabs'
import { AddCategoryModal } from '@/components/categories/AddCategoryModal/AddCategoryModal'
import { AddSubcategoryModal } from '@/components/categories/AddSubcategoryModal/AddSubcategoryModal'
import { AddBrandModal } from '@/components/categories/AddBrandModal/AddBrandModal'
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
              Add Category
            </Button>
            <Button size="sm" onClick={() => setAddSubcategoryOpen(true)}>
              Add Subcategory
            </Button>
            <Button size="sm" onClick={() => setAddBrandOpen(true)}>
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

      <AddCategoryModal open={addCategoryOpen} onOpenChange={setAddCategoryOpen} />
      <AddSubcategoryModal open={addSubcategoryOpen} onOpenChange={setAddSubcategoryOpen} />
      <AddBrandModal open={addBrandOpen} onOpenChange={setAddBrandOpen} />
    </div>
  )
}
