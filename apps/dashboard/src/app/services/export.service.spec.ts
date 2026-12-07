import { ExportService } from './export.service';

describe('ExportService CSV export', () => {
  let service: ExportService;
  let downloadSpy: jasmine.Spy;

  beforeEach(() => {
    service = new ExportService();
    downloadSpy = spyOn<any>(service, 'downloadFile');
  });

  it('neutralizes formula-like headers and string cells while preserving CSV escaping', () => {
    service.exportToCSV(
      [{
        '=SUM(1,1)': '=HYPERLINK("https://example.test")',
        note: 'hello, world',
        amount: -10
      }],
      'report.csv'
    );

    expect(downloadSpy).toHaveBeenCalledWith(
      `"'=SUM(1,1)","'=HYPERLINK(""https://example.test"")","note","amount"\\r\\n"'=HYPERLINK(""https://example.test"")","hello, world","-10"`,
      'report.csv',
      'text/csv;charset=utf-8;'
    );
  });

  it('neutralizes formulas preceded by whitespace', () => {
    service.exportToCSV([{ value: '  +cmd' }], 'report.csv');

    expect(downloadSpy).toHaveBeenCalledWith(
      `"value"\\r\\n"'  +cmd"`,
      'report.csv',
      'text/csv;charset=utf-8;'
    );
  });
});
