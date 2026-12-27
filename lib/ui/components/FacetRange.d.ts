import type { DateRangeFacet } from "./filterModel.js";
/** The calendar and quick ranges of one facet. In a chip or in the phone tray. */
export declare const FacetRange: <Row>({ facet: { key, presets, today, min, max }, beside, }: {
    facet: DateRangeFacet<Row>;
    beside: boolean;
}) => import("react").JSX.Element;
