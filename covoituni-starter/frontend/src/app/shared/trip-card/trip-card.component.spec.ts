import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Trip } from '../../core/models';
import { TripCardComponent } from './trip-card.component';

const trip: Trip = {
  id: 42,
  driverId: 1,
  origin: 'La Marsa',
  destination: 'Campus',
  departureAt: new Date(Date.now() + 26 * 3600_000).toISOString(),
  seatsTotal: 4,
  seatsAvailable: 3,
  pricePerSeat: 3.5,
  carModel: 'Peugeot 208',
  status: 'OPEN',
  createdAt: new Date().toISOString(),
};

describe('TripCardComponent', () => {
  let fixture: ComponentFixture<TripCardComponent>;

  const render = (t: Trip) => {
    fixture.componentRef.setInput('trip', t);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [TripCardComponent] });
    fixture = TestBed.createComponent(TripCardComponent);
  });

  it('shows the route, the formatted price and the seats left', () => {
    const el = render(trip);
    expect(el.textContent).toContain('La Marsa → Campus');
    expect(el.textContent).toContain('3,500 DT');
    expect(el.textContent).toContain('3 place(s) restante(s)');
  });

  it('emits the trip id through @Output when the button is clicked', () => {
    let emitted: number | undefined;
    fixture.componentInstance.book.subscribe((id) => (emitted = id));
    const el = render(trip);
    el.querySelector('button')!.click();
    expect(emitted).toBe(42);
  });

  it('shows "Complet" and no button when there are no seats left', () => {
    const el = render({ ...trip, seatsAvailable: 0 });
    expect(el.textContent).toContain('Complet');
    expect(el.querySelector('button')).toBeNull();
  });
});
