import { categoryLabels } from "@servicehub/shared/catalog";
import { panel, statuses } from "./management";
type Section =
  | "overview"
  | "users"
  | "bookings"
  | "services"
  | "reviews"
  | "audit-logs"
  | "reports"
  | "providers"
  | "categories"
  | "settings";
function bar(size: string) {
  return <div className={"max-w-full rounded-lg bg-primary/10 " + size} />;
}
function repeat(count: number, content: React.ReactNode) {
  return Array.from({ length: count }, (_, i) => (
    <div className="min-w-0" key={i}>
      {content}
    </div>
  ));
}
function Fields() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {repeat(
        2,
        <>
          {bar("h-5 w-24")}
          {bar("mt-1 h-5 w-3/4")}
        </>,
      )}
    </div>
  );
}
function Metrics({ overview }: { overview: boolean }) {
  return (
    <div
      className={
        overview
          ? "grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
          : "grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      }
    >
      {repeat(
        4,
        <div className={panel}>
          {bar("h-5 w-32")}
          {bar(overview ? "mt-3 h-9 w-14" : "mt-3 h-8 w-14")}
        </div>,
      )}
    </div>
  );
}
function Content({ section }: { section: Section }) {
  const title = bar("h-7 w-44"),
    meta = bar("mt-2 h-4 w-3/5"),
    action = bar("my-3 h-5 w-32"),
    badge = bar("h-7 w-24");
  const heading = (
    <div className="flex justify-between gap-3">
      {title}
      {badge}
    </div>
  );
  const tabs = (
    <div className="flex flex-wrap gap-3">
      {repeat(section === "reports" ? 3 : 2, bar("h-11 w-24"))}
    </div>
  );
  switch (section) {
    case "overview":
      return (
        <>
          <Metrics overview />
          <div className="grid gap-5 md:grid-cols-2">
            {repeat(
              2,
              <div className={panel}>
                {bar("size-11")}
                {bar("mt-4 h-7 w-48")}
                {meta}
                {bar("mt-6 h-12 w-44")}
              </div>,
            )}
          </div>
        </>
      );
    case "reports":
      return (
        <>
          {tabs}
          <Metrics overview={false} />
          <div className={panel}>
            {title}
            {meta}
            <div className="mt-6 grid gap-5">
              {repeat(
                Object.keys(statuses).length,
                <>
                  <div className="flex justify-between">
                    {bar("h-5 w-24")}
                    {bar("h-5 w-14")}
                  </div>
                  {bar("mt-2 h-2 w-full")}
                </>,
              )}
            </div>
            {bar("mt-6 h-6 w-56")}
            {meta}
          </div>
        </>
      );
    case "settings":
      return (
        <div className={panel + " space-y-4"}>
          {title}
          <Fields />
          {action}
        </div>
      );
    case "categories":
      return (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {repeat(
            Object.keys(categoryLabels).length,
            <div className={panel}>
              {title}
              {meta}
              {action}
            </div>,
          )}
        </div>
      );
    case "audit-logs":
      return (
        <>
          {tabs}
          {meta}
          <div className="grid gap-3">
            {repeat(
              4,
              <div className={panel}>
                {bar("h-5 w-52")}
                {bar("mt-1 h-6 w-64")}
                {action}
              </div>,
            )}
          </div>
        </>
      );
    case "providers":
      return (
        <>
          {tabs}
          <div className={panel + " space-y-5"}>
            <div>
              {heading}
              {meta}
            </div>
            <Fields />
            {bar("h-10 w-full")}
            <div className="border-t border-border pt-5">
              {bar("h-5 w-40")}
              {bar("mt-2 h-20 w-full")}
              <div className="mt-4 flex gap-3">{repeat(2, bar("h-12 w-28"))}</div>
            </div>
          </div>
        </>
      );
    default: {
      const services = section === "services";
      return (
        <>
          <div className="flex flex-wrap items-end gap-3">
            {Array.from({ length: services || section === "users" ? 3 : 2 }, (_, i) => (
              <div key={i} className={i ? "min-w-0 flex-[1_1_10rem]" : "min-w-0 flex-[2_1_15rem]"}>
                {bar("h-5 w-2/3")}
                {bar("mt-2 h-12 w-full")}
              </div>
            ))}
            {bar("h-12 w-32")}
            {bar("h-11 w-12")}
          </div>
          <div className={services ? "grid gap-4 sm:grid-cols-2" : "grid gap-4"}>
            {repeat(
              services ? 6 : 4,
              <div className={panel}>
                {services ? (
                  <>
                    {badge}
                    {bar("mt-3 h-7 w-44")}
                    {meta}
                    {bar("mt-3 h-6 w-36")}
                    {action}
                  </>
                ) : section === "reviews" ? (
                  <>
                    {bar("h-6 w-24")}
                    {bar("mt-2 h-7 w-44")}
                    {meta}
                    {bar("mt-3 h-6 w-3/4")}
                  </>
                ) : (
                  <>
                    {heading}
                    {bar("mt-2 h-5 w-2/5")}
                    {meta}
                    {action}
                  </>
                )}
              </div>,
            )}
          </div>
        </>
      );
    }
  }
}
export function AdminSkeleton({ section }: { section: Section }) {
  return (
    <div role="status">
      <span className="sr-only">Loading {section.replace("-", " ")}…</span>
      <div
        aria-hidden="true"
        className={
          "motion-safe:animate-pulse " +
          (section === "overview" ? "space-y-7" : "space-y-6") +
          (section === "providers" || section === "settings" ? " max-w-4xl" : "")
        }
      >
        <div>
          {bar("h-8 w-52 sm:h-9")}
          {section !== "settings" && bar("mt-2 h-6 w-2/3")}
        </div>
        <Content section={section} />
      </div>
    </div>
  );
}
