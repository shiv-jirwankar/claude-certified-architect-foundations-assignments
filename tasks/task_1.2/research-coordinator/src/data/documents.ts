/**
 * Sample "documents" for the document-analysis subagent.
 * Deliberately incomplete (no tidal, no fusion) so the subagent has to say
 * "not covered" and the coordinator has to rely on other sources.
 */
export interface SourceDocument {
  id: string;
  text: string;
}

export const DOCUMENTS: SourceDocument[] = [
  {
    id: "doc-1-solar-wind",
    text:
      "Solar photovoltaic (PV) panels convert sunlight directly into electricity using semiconductor cells. " +
      "Wind turbines convert the kinetic energy of moving air into electricity via a rotor and generator; " +
      "they can be onshore or offshore. Both technologies are variable: output depends on weather, " +
      "so grids need storage, flexible generation, or transmission to balance supply and demand.",
  },
  {
    id: "doc-2-geothermal-hydro",
    text:
      "Geothermal energy taps heat from the Earth's crust, using steam or hot water to drive turbines or provide " +
      "direct heating. It can run around the clock, making it a steady source, but good resources are " +
      "concentrated in specific regions such as volcanic or tectonically active areas. " +
      "Hydropower uses flowing water, often behind dams, and is the largest renewable electricity source globally.",
  },
  {
    id: "doc-3-bioenergy",
    text:
      "Biomass energy comes from organic material such as crop residues, wood, and organic waste. " +
      "It can be burned for heat and power, converted to biogas through anaerobic digestion, " +
      "or processed into liquid biofuels. Its climate benefit depends heavily on feedstock choice " +
      "and how sustainably the biomass is sourced.",
  },
];
