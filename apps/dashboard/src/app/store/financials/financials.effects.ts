import { Injectable } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { FinancialService } from '../../services/financial.service';
import * as FinancialsActions from './financials.actions';

const getErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : 'An unexpected error occurred';

@Injectable()
export class FinancialsEffects {
  constructor(
    private readonly actions$: Actions,
    private readonly financialService: FinancialService
  ) {}

  loadFinancialSummary$ = createEffect(() =>
    this.actions$.pipe(
      ofType(FinancialsActions.loadFinancialSummary),
      switchMap(({ startDate, endDate, propertyIds }) =>
        this.financialService.getSummary(startDate, endDate, propertyIds).pipe(
          map(summary => FinancialsActions.loadFinancialSummarySuccess({ summary })),
          catchError(error =>
            of(FinancialsActions.loadFinancialSummaryFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  loadRevenueBreakdown$ = createEffect(() =>
    this.actions$.pipe(
      ofType(FinancialsActions.loadRevenueBreakdown),
      switchMap(({ startDate, endDate, groupBy }) =>
        this.financialService.getRevenueBreakdown(startDate, endDate, groupBy).pipe(
          map(breakdown => FinancialsActions.loadRevenueBreakdownSuccess({ breakdown })),
          catchError(error =>
            of(FinancialsActions.loadRevenueBreakdownFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  loadExpenseBreakdown$ = createEffect(() =>
    this.actions$.pipe(
      ofType(FinancialsActions.loadExpenseBreakdown),
      switchMap(({ startDate, endDate, groupBy }) =>
        this.financialService.getExpenseBreakdown(startDate, endDate, groupBy).pipe(
          map(breakdown => FinancialsActions.loadExpenseBreakdownSuccess({ breakdown })),
          catchError(error =>
            of(FinancialsActions.loadExpenseBreakdownFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  loadCashFlow$ = createEffect(() =>
    this.actions$.pipe(
      ofType(FinancialsActions.loadCashFlow),
      switchMap(({ startDate, endDate, interval }) =>
        this.financialService.getCashFlow(startDate, endDate, interval).pipe(
          map(cashFlow => FinancialsActions.loadCashFlowSuccess({ cashFlow })),
          catchError(error =>
            of(FinancialsActions.loadCashFlowFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  loadRoiData$ = createEffect(() =>
    this.actions$.pipe(
      ofType(FinancialsActions.loadRoiData),
      switchMap(({ propertyIds }) =>
        this.financialService.getROI(propertyIds).pipe(
          map(roiData => FinancialsActions.loadRoiDataSuccess({ roiData })),
          catchError(error =>
            of(FinancialsActions.loadRoiDataFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  loadProjections$ = createEffect(() =>
    this.actions$.pipe(
      ofType(FinancialsActions.loadProjections),
      switchMap(({ months }) =>
        this.financialService.getProjections(months).pipe(
          map(projections => FinancialsActions.loadProjectionsSuccess({ projections })),
          catchError(error =>
            of(FinancialsActions.loadProjectionsFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );
}
