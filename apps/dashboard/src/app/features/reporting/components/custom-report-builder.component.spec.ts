import { FormControl, FormGroup, Validators } from '@angular/forms';
import { CustomReportBuilderComponent } from './custom-report-builder.component';

describe('CustomReportBuilderComponent', () => {
  let component: CustomReportBuilderComponent;

  beforeEach(() => {
    component = new CustomReportBuilderComponent();
    component.form = new FormGroup({
      metrics: new FormControl<string[]>([], {
        nonNullable: true,
        validators: Validators.required
      })
    });
  });

  it('updates the required metrics control when metrics are selected', () => {
    component.onMetricsChange(['revenue', 'occupancy']);

    expect(component.selectedMetrics).toEqual(['revenue', 'occupancy']);
    expect(component.form.get('metrics')?.value).toEqual(['revenue', 'occupancy']);
    expect(component.form.get('metrics')?.valid).toBeTrue();
  });

  it('keeps the required metrics control invalid when selection is empty', () => {
    component.onMetricsChange([]);

    expect(component.selectedMetrics).toEqual([]);
    expect(component.form.get('metrics')?.value).toEqual([]);
    expect(component.form.get('metrics')?.invalid).toBeTrue();
  });

  it('removes duplicate metric selections', () => {
    component.onMetricsChange(['revenue', 'revenue']);

    expect(component.form.get('metrics')?.value).toEqual(['revenue']);
  });
});
