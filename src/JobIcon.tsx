import {
  BadgeCheck,
  BookOpen,
  BriefcaseBusiness,
  Brush,
  Calculator,
  Camera,
  CarFront,
  ChefHat,
  Coffee,
  Fish,
  Flower2,
  GraduationCap,
  Hammer,
  HardHat,
  Headphones,
  HeartHandshake,
  Landmark,
  LaptopMinimalCheck,
  LockKeyhole,
  Palette,
  Pill,
  Scale,
  Scissors,
  ShieldCheck,
  Shirt,
  ShoppingBasket,
  Sparkles,
  Stethoscope,
  Store,
  Truck,
  Wheat,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";

const bySector: Record<string, LucideIcon> = {
  "Administración pública": Landmark,
  Agricultura: Wheat,
  Comercio: Store,
  "Comunicación y diseño": Palette,
  Construcción: HardHat,
  Dirección: BriefcaseBusiness,
  Educación: GraduationCap,
  Hostelería: ChefHat,
  "Industria y oficios": Hammer,
  Informática: LaptopMinimalCheck,
  "Ingeniería y ciencia": Calculator,
  "Oficinas y atención al cliente": Headphones,
  Sanidad: Stethoscope,
  Seguridad: ShieldCheck,
  "Servicios personales": Sparkles,
  "Transporte y logística": Truck,
  "Ventas y empresa": BriefcaseBusiness,
};
const byJob: [RegExp, LucideIcon][] = [
  [/mecanico|chapista/, Wrench],
  [/camarero|barista|barman/, Coffee],
  [/pescad/, Fish],
  [/administrativo|contable|auditor/, Calculator],
  [/electric/, Zap],
  [/camisero|modista|costurero|sastre/, Shirt],
  [/florista|jardinero/, Flower2],
  [/farmac/, Pill],
  [/cajero|reponedor/, ShoppingBasket],
  [/abogado/, Scale],
  [/cuidador|social|domicilio/, HeartHandshake],
  [/peluquero|barbero/, Scissors],
  [/pintor/, Brush],
  [/taxista|^conductor$|autoescuela/, CarFront],
  [/cerrajero/, LockKeyhole],
  [/policia|guardia/, BadgeCheck],
  [/fotografo/, Camera],
  [/^maestro/, BookOpen],
];
export function JobIcon({ job }: { job: { id: string; sector: string } }) {
  const Icon =
    byJob.find(([re]) => re.test(job.id))?.[1] ??
    bySector[job.sector] ??
    BriefcaseBusiness;
  return (
    <span
      aria-hidden="true"
      className={"trade tone" + ((job.id.charCodeAt(1) + job.id.length) % 5)}
    >
      {job.id === "fontanero" ? (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          stroke="currentColor"
          strokeLinejoin="round"
          strokeWidth="2"
        >
          <path d="M4 6h12a10 10 0 0 1 10 10v4h-8v-4q0-2-2-2H4ZM2 4h4v12H2zM16 19h12v3H16zM22 24q-6 7 0 7t0-7Z" />
        </svg>
      ) : (
        <Icon />
      )}
    </span>
  );
}
