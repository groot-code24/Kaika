// Smoke test for the mobile test setup: renders UI kit components through jest-expo,
// and checks the brand tokens from the spec (section 5) stay as specified.
import { render, screen } from '@testing-library/react-native';
import { H1, Wordmark } from '../src/ui/kit';
import { colors, phaseColor, phaseName } from '../src/ui/theme';

describe('ui kit', () => {
  it('renders the wordmark as a header', async () => {
    await render(<Wordmark />);
    expect(screen.getByRole('header')).toHaveTextContent('Kaika');
  });

  it('renders a heading', async () => {
    await render(<H1>Your hormones, in plain words.</H1>);
    expect(screen.getByText('Your hormones, in plain words.')).toBeOnTheScreen();
  });
});

describe('brand tokens', () => {
  it('match the spec', () => {
    expect(colors).toMatchObject({ bg: '#faf3f1', card: '#ffffff', ink: '#2b1b24', plum: '#5b2a45', rose: '#c8577a', muted: '#7d6872', line: '#ecdcd6' });
    expect(phaseColor).toEqual({ period: '#c8577a', follicular: '#6f9f88', fertile: '#d99a4e', luteal: '#8a6fb0', unknown: '#cbbcc2' });
  });

  it('give every phase a plain name, so meaning never rests on colour alone', () => {
    for (const p of Object.keys(phaseColor)) expect(phaseName[p as keyof typeof phaseName]).toBeTruthy();
  });
});
