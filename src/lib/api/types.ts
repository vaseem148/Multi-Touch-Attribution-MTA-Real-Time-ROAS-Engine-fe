// Names for the generated API schemas, narrowed where the document only says "string".
import type { components } from './schema';

type Schemas = components['schemas'];

export const MODELS = [
  'first_touch',
  'last_touch',
  'last_non_direct',
  'linear',
  'position',
  'time_decay',
  'markov',
  'shapley',
  'calibrated',
] as const;
/** The eight ways to split an order over its visits, and the ninth that experiments correct. */
export type Model = (typeof MODELS)[number];
export const CLICK_MODELS = MODELS.filter((model) => model !== 'calibrated');

/** Money per model for one visit. A model may be missing when it has not been trained yet. */
export type Credit = Partial<Record<Model, number>>;

export type Role = Schemas['Role'];
export type AuthSession = Schemas['AuthSession'];
export type User = Schemas['UserOut'];
export type Me = Schemas['MeOut'];
export type ApiErrorBody = Schemas['ErrorResponse'];

export type ChannelKind = 'paid' | 'owned' | 'earned' | 'direct' | 'none';
export type CatalogChannel = Omit<Schemas['ChannelOut'], 'kind'> & { kind: ChannelKind };
export type Named = Schemas['NamedOut'];
export type Catalog = Omit<Schemas['CatalogOut'], 'channels'> & { channels: CatalogChannel[] };
export type Workspace = Omit<Schemas['WorkspaceOut'], 'defaultModel'> & { defaultModel: Model };
export type Member = Schemas['MemberOut'];

export type Period = Schemas['PeriodOut'];
export type Forecast = Schemas['ForecastOut'];
export type Kpi = Schemas['Kpi'];
export type KpiKey =
  'revenue' | 'orders' | 'spend' | 'roas' | 'mer' | 'costPerNewOrder' | 'orderValue' | 'refunds';
export type Overview = Omit<Schemas['OverviewOut'], 'kpis' | 'model'> & {
  model: Model;
  kpis: Record<KpiKey, Kpi>;
};
export type Live = Schemas['LiveOut'];
export type LiveOrder = Schemas['LiveOrder'];
export type LiveTotals = Schemas['LiveTotals'];
export type Performance = Schemas['PerformanceOut'];
export type PerformanceRow = Schemas['PerformanceRow'];
export type ModelsReport = Omit<Schemas['ModelsOut'], 'revenue' | 'accuracy'> & {
  revenue: Partial<Record<Model, Record<string, number>>>;
  accuracy: Partial<Record<Model, number>> | null;
};
export type Training = Schemas['TrainingOut'];
export type Journeys = Schemas['JourneysOut'];
export type Path = Schemas['PathOut'];
export type RoleCounts = Schemas['RoleOut'];
export type OrderRow = Schemas['OrderRow'];
export type OrderPage = Schemas['OrdersOut'];
export type Touch = Omit<Schemas['TouchOut'], 'credit'> & { credit: Credit };
export type Order = Omit<Schemas['OrderOut'], 'touches'> & { touches: Touch[] };
export type Maturity = Schemas['MaturityOut'];
export type MaturityCurve = Schemas['app__modules__analytics__schemas__CurveOut'];
export type Explain = Schemas['ExplainOut'];
export type Effect = Schemas['EffectOut'];

export type ExperimentResult = Schemas['ResultOut'];
export type Experiment = Schemas['ExperimentOut'];
export type Design = Schemas['DesignOut'];
export type Calibration = Schemas['CalibrationOut'];

export type Curves = Schemas['CurvesOut'];
export type ResponseCurve = Schemas['app__modules__budget__router__CurveOut'];
export type Plan = Omit<Schemas['PlanOut'], 'model'> & { model: Model };
export type PlanRow = Schemas['PlanRow'];
export type Limit = Schemas['Limit'];
export type Simulation = Schemas['SimulationOut'];
export type Applied = Schemas['AppliedOut'];

export type Market = Schemas['MarketOut'];
export type Alert = Schemas['AlertOut'];
export type AlertKind = Alert['kind'];
export type AlertList = Schemas['AlertsOut'];
export type AlertRule = Schemas['RuleOut'];
export type Answer = Schemas['AskOut'];
export type Fact = Schemas['Fact'];

export type TrackingHealth = Schemas['TrackingHealthOut'];
export type Check = Schemas['CheckOut'];
export type TrackedEvent = Schemas['EventOut'];
export type ApiKey = Schemas['KeyOut'];
export type KeyCreated = Schemas['KeyCreatedOut'];
export type ChannelRule = Schemas['RuleIn'];
export type Classified = Schemas['ClassifyOut'];
export type Connector = Schemas['ConnectorOut'];
export type ImportRequest = Schemas['ImportIn'];
export type ImportResult = Schemas['ImportOut'];
export type PastImport = Schemas['PastImport'];
export type Erased = Schemas['ErasedOut'];

export type Shop = Schemas['ShopOut'];
export type Product = Schemas['ProductOut'];
export type ShopOrder = Omit<Schemas['ShopOrderOut'], 'journey'> & { journey: OwnJourney | null };
export type JourneyStep = Omit<Schemas['StepOut'], 'credit'> & { credit: Credit };
export type OwnJourney = { steps: JourneyStep[]; otherDevices: number };

export type Health = {
  status: string;
  seed: {
    state: 'pending' | 'running' | 'done' | 'failed' | string;
    step: string;
    percent: number;
  };
  ai: { enabled: boolean; breaker: string };
};
