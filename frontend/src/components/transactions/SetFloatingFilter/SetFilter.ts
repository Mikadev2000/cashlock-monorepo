import type { IFilterParams } from 'ag-grid-community'

type SetModel = { values: string[] } | null

export class SetFilter {
  private params!: IFilterParams
  private model: SetModel = null

  init(params: IFilterParams): void {
    this.params = params
  }

  getGui(): HTMLElement {
    return document.createElement('div')
  }

  isFilterActive(): boolean {
    return this.model !== null
  }

  doesFilterPass(params: { data: Record<string, unknown> }): boolean {
    const field = this.params.column.getColId() as string
    const value = params.data[field]
    if (typeof value !== 'string') return false
    return this.model!.values.includes(value)
  }

  getModel(): SetModel {
    return this.model
  }

  setModel(model: SetModel): void {
    this.model = model
  }
}
