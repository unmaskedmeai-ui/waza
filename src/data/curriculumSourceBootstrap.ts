// Lazy bootstrap-only source loading for the authenticated Super Admin import action.
// Learner views continue to read published curriculum from Supabase; source JSON is not
// downloaded into the learner bundle unless a Super Admin explicitly imports it.
type CurriculumSource = {
  meta: Record<string, any>;
  strand: { id: string; title: string; grade?: number; topics: unknown[] };
};

type JsonModule = { default: CurriculumSource };
type JsonLoader = () => Promise<JsonModule>;

const modules: JsonLoader[] = [
  () => import('../../curriculum/sources/grade-7-integrated-science-force-and-energy.json'),
  () => import('../../curriculum/sources/grade-7-integrated-science-living-things-and-the-environment.json'),
  () => import('../../curriculum/sources/grade-7-integrated-science-mixtures-elements-and-compounds.json'),
  () => import('../../curriculum/sources/grade-7-integrated-science-scientific-investigation.json'),
  () => import('../../curriculum/sources/waza_g7_pretechnical_entrepreneurship.json'),
  () => import('../../curriculum/sources/waza_g7_pretechnical_materials_for_production.json'),
  () => import('../../curriculum/sources/waza_g7_pretechnical_strand1_foundations.json'),
  () => import('../../curriculum/sources/waza_g7_pretechnical_strand2_communication.json'),
  () => import('../../curriculum/sources/waza_g7_pretechnical_tools_and_production.json'),
  () => import('../../curriculum/sources/waza_g7_strand1_numbers.json'),
  () => import('../../curriculum/sources/waza_g7_strand2_algebra.json'),
  () => import('../../curriculum/sources/waza_g7_strand3_measurement.json'),
  () => import('../../curriculum/sources/waza_g7_strand4_geometry.json'),
];

export async function loadGrade7CurriculumSources(): Promise<CurriculumSource[]> {
  const loaded = await Promise.all(modules.map(async (load) => (await load()).default));
  return loaded
    .filter((source) => source?.strand?.id && source?.strand?.topics?.length)
    .sort((a, b) => a.strand.id.localeCompare(b.strand.id));
}
