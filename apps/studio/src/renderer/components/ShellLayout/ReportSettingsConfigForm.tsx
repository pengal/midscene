import type {
  StudioReportOutputFormat,
  StudioReportSettings,
} from '../../../shared/report-settings';

export interface ReportSettingsConfigFormProps {
  value?: StudioReportSettings;
  onChange: (settings: StudioReportSettings) => void;
}

export function ReportSettingsConfigForm({
  value = {},
  onChange,
}: ReportSettingsConfigFormProps) {
  return (
    <section className="relative z-10 px-[21px]">
      <h3 className="m-0 font-sans text-[14px] font-semibold leading-[20px] text-text-primary">
        Report Config
      </h3>
      <label className="mt-[12px] flex flex-col gap-[8px] font-sans text-[13px] text-text-primary">
        Report Output Format
        <select
          aria-label="Report output format"
          className="h-[36px] rounded-[8px] border border-border-control bg-surface-elevated px-[10px] text-[13px] text-text-primary outline-none focus:border-brand"
          onChange={(event) =>
            onChange({
              outputFormat: event.target.value as StudioReportOutputFormat,
            })
          }
          value={value.outputFormat ?? 'single-html'}
        >
          <option value="single-html">Single HTML</option>
          <option value="html-and-external-assets">
            HTML and external assets
          </option>
        </select>
      </label>
      <p className="mb-0 mt-[8px] font-sans text-[12px] leading-[18px] text-text-secondary">
        Changes apply on the next Agent connection.
      </p>
    </section>
  );
}
