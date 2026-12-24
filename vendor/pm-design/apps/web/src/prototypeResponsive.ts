/** Constrain form controls without clipping content or changing page navigation. */
export const PROTOTYPE_RESPONSIVE_CSS = `
/* PM Design: shrinkable form items and independently scrolling tables. */
:is(.screen,.modal,.drawer) :is(.filter-item,.form-item,.query-item,.field-control,.form-control,.modal-body,.drawer-body){
  min-width:0 !important;max-width:100%;box-sizing:border-box;
}
:is(.screen,.modal,.drawer) :is(.filter-item,.form-item,.query-item,.field-control,.form-control) :is(input,select,textarea){
  min-width:0 !important;max-width:100% !important;box-sizing:border-box !important;
}
:is(.screen,.modal,.drawer) :is(.filter-row,.query-row,.search-row,.filter-actions,.form-actions){
  min-width:0;max-width:100%;flex-wrap:wrap;box-sizing:border-box;
}
/* Structural match also covers AI date-range containers with arbitrary class names. */
:is(.screen,.modal,.drawer) :has(> input[type="date"] ~ input[type="date"]),
:is(.screen,.modal,.drawer) :has(> input[type="datetime-local"] ~ input[type="datetime-local"]){
  display:flex !important;flex-wrap:nowrap !important;flex-direction:row !important;align-items:center;
  min-width:0 !important;max-width:100% !important;box-sizing:border-box !important;gap:6px;width:max-content !important;
}
:is(.screen,.modal,.drawer) :has(> input[type="date"] ~ input[type="date"]) > input[type="date"],
:is(.screen,.modal,.drawer) :has(> input[type="datetime-local"] ~ input[type="datetime-local"]) > input[type="datetime-local"]{
  flex:0 1 124px !important;width:124px !important;min-width:0 !important;
  max-width:100% !important;box-sizing:border-box !important;
}
/* Keep range fields together; the query row wraps whole fields instead. */
:is(.screen,.modal,.drawer) :is(.filter-row,.filter-grid,.query-row,.query-grid,.search-row,.search-grid):has(input:is([type="date"],[type="datetime-local"])){
  display:flex !important;flex-wrap:wrap !important;align-items:flex-end;gap:12px 16px;
}
:is(.screen,.modal,.drawer) :has(> :is(div,span) > input[type="date"] ~ input[type="date"]),
:is(.screen,.modal,.drawer) :has(> :is(div,span) > input[type="datetime-local"] ~ input[type="datetime-local"]){
  flex:0 1 auto !important;width:max-content !important;min-width:0 !important;max-width:100% !important;
}
:is(.screen,.modal,.drawer) :has(> input[type="datetime-local"] ~ input[type="datetime-local"]) > input[type="datetime-local"]{
  flex-basis:184px !important;width:184px !important;
}
:is(.screen,.modal,.drawer) :is(.table-wrap,.table-wrapper,.table-container,.table-scroll){
  min-width:0 !important;max-width:100% !important;overflow-x:auto !important;box-sizing:border-box;
}
`;
