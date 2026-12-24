import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AvatarComponent } from './avatar.component';

describe('AvatarComponent', () => {
  let fixture: ComponentFixture<AvatarComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AvatarComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AvatarComponent);
  });

  it('renders single uppercase initial when src is missing', () => {
    fixture.componentRef.setInput('name', 'Alice Wong');
    fixture.detectChanges();

    const img = fixture.nativeElement.querySelector('img');
    const text = fixture.nativeElement.textContent?.trim();
    expect(img).toBeNull();
    expect(text).toBe('A');
  });

  it('renders single Thai initial when name is Thai and src is empty', () => {
    fixture.componentRef.setInput('name', 'สมชาย ใจดี');
    fixture.componentRef.setInput('src', '');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent?.trim()).toBe('ส');
  });

  it('renders image when src is provided and falls back to single initial on error', () => {
    fixture.componentRef.setInput('name', 'Kai Tester');
    fixture.componentRef.setInput('src', 'https://example.com/avatar.png');
    fixture.detectChanges();

    const img: HTMLImageElement | null = fixture.nativeElement.querySelector('img');
    expect(img).not.toBeNull();
    expect(img?.getAttribute('src')).toBe('https://example.com/avatar.png');

    img?.dispatchEvent(new Event('error'));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('img')).toBeNull();
    expect(fixture.nativeElement.textContent?.trim()).toBe('K');
  });
});
