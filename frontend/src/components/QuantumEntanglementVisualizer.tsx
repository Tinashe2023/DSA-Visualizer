import { useMemo, useState } from 'react';
import { Atom, RefreshCw, Sparkles } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';

type Complex = { re: number; im: number };

type Preset = 'bell' | 'ghz' | 'w';

const ZERO: Complex = { re: 0, im: 0 };
const ONE_OVER_SQRT_2 = 1 / Math.sqrt(2);

function complex(re: number, im = 0): Complex {
  return { re, im };
}

function add(a: Complex, b: Complex): Complex {
  return complex(a.re + b.re, a.im + b.im);
}

function sub(a: Complex, b: Complex): Complex {
  return complex(a.re - b.re, a.im - b.im);
}

function mul(a: Complex, b: Complex): Complex {
  return complex(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
}

function conj(a: Complex): Complex {
  return complex(a.re, -a.im);
}

function magnitudeSquared(a: Complex): number {
  return a.re * a.re + a.im * a.im;
}

function makeZeroState(qubits: number): Complex[] {
  const size = 1 << qubits;
  const state = Array.from({ length: size }, () => complex(0));
  state[0] = complex(1);
  return state;
}

function indexToBitString(index: number, qubits: number): string {
  return index.toString(2).padStart(qubits, '0');
}

function applySingleQubitGate(state: Complex[], qubits: number, targetQubit: number, gate: 'H' | 'X' | 'Z'): Complex[] {
  const next = [...state];
  const targetBit = qubits - 1 - targetQubit;

  for (let basis = 0; basis < state.length; basis++) {
    if (((basis >> targetBit) & 1) === 1) {
      continue;
    }

    const pair = basis | (1 << targetBit);
    const a0 = state[basis];
    const a1 = state[pair];

    if (gate === 'H') {
      next[basis] = complex((a0.re + a1.re) * ONE_OVER_SQRT_2, (a0.im + a1.im) * ONE_OVER_SQRT_2);
      next[pair] = complex((a0.re - a1.re) * ONE_OVER_SQRT_2, (a0.im - a1.im) * ONE_OVER_SQRT_2);
    }

    if (gate === 'X') {
      next[basis] = a1;
      next[pair] = a0;
    }

    if (gate === 'Z') {
      next[basis] = a0;
      next[pair] = complex(-a1.re, -a1.im);
    }
  }

  return next;
}

function applyCnot(state: Complex[], qubits: number, controlQubit: number, targetQubit: number): Complex[] {
  if (controlQubit === targetQubit) {
    return state;
  }

  const next = Array.from({ length: state.length }, () => ZERO);
  const controlBit = qubits - 1 - controlQubit;
  const targetBit = qubits - 1 - targetQubit;

  for (let basis = 0; basis < state.length; basis++) {
    const control = (basis >> controlBit) & 1;
    const flipped = control ? basis ^ (1 << targetBit) : basis;
    next[flipped] = state[basis];
  }

  return next;
}

function reducedDensityOneQubit(state: Complex[], qubits: number, qubit: number): number[][] {
  const bit = qubits - 1 - qubit;
  const rho = [
    [0, 0],
    [0, 0],
  ];

  for (let i = 0; i < state.length; i++) {
    for (let j = 0; j < state.length; j++) {
      const iRest = i & ~(1 << bit);
      const jRest = j & ~(1 << bit);
      if (iRest !== jRest) {
        continue;
      }
      const ib = (i >> bit) & 1;
      const jb = (j >> bit) & 1;
      const term = mul(state[i], conj(state[j]));
      rho[ib][jb] += term.re;
    }
  }

  return rho;
}

function reducedDensityTwoQubits(state: Complex[], qubits: number, qa: number, qb: number): number[][] {
  const bitA = qubits - 1 - qa;
  const bitB = qubits - 1 - qb;
  const rho = Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => 0));

  const toPairIndex = (value: number) => {
    const a = (value >> bitA) & 1;
    const b = (value >> bitB) & 1;
    return (a << 1) | b;
  };

  for (let i = 0; i < state.length; i++) {
    for (let j = 0; j < state.length; j++) {
      const mask = ~((1 << bitA) | (1 << bitB));
      if ((i & mask) !== (j & mask)) {
        continue;
      }
      const pi = toPairIndex(i);
      const pj = toPairIndex(j);
      const term = mul(state[i], conj(state[j]));
      rho[pi][pj] += term.re;
    }
  }

  return rho;
}

function entropyFromEigenvalues(values: number[]): number {
  return values.reduce((sum, value) => {
    if (value <= 1e-10) {
      return sum;
    }
    return sum - value * Math.log2(value);
  }, 0);
}

function eigenvalues2x2(m: number[][]): number[] {
  const trace = m[0][0] + m[1][1];
  const det = m[0][0] * m[1][1] - m[0][1] * m[1][0];
  const disc = Math.max(trace * trace - 4 * det, 0);
  const root = Math.sqrt(disc);
  return [(trace + root) / 2, (trace - root) / 2];
}

function jacobiEigenvalues4x4(input: number[][]): number[] {
  const matrix = input.map(row => [...row]);
  const n = 4;

  for (let step = 0; step < 40; step++) {
    let p = 0;
    let q = 1;
    let max = Math.abs(matrix[p][q]);

    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const candidate = Math.abs(matrix[i][j]);
        if (candidate > max) {
          max = candidate;
          p = i;
          q = j;
        }
      }
    }

    if (max < 1e-10) {
      break;
    }

    const theta = (matrix[q][q] - matrix[p][p]) / (2 * matrix[p][q]);
    const t = Math.sign(theta) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
    const c = 1 / Math.sqrt(1 + t * t);
    const s = t * c;

    const app = matrix[p][p];
    const aqq = matrix[q][q];
    const apq = matrix[p][q];

    matrix[p][p] = c * c * app - 2 * s * c * apq + s * s * aqq;
    matrix[q][q] = s * s * app + 2 * s * c * apq + c * c * aqq;
    matrix[p][q] = 0;
    matrix[q][p] = 0;

    for (let r = 0; r < n; r++) {
      if (r === p || r === q) {
        continue;
      }
      const arp = matrix[r][p];
      const arq = matrix[r][q];
      matrix[r][p] = c * arp - s * arq;
      matrix[p][r] = matrix[r][p];
      matrix[r][q] = s * arp + c * arq;
      matrix[q][r] = matrix[r][q];
    }
  }

  return Array.from({ length: n }, (_, i) => matrix[i][i]);
}

function formatComplex(value: Complex): string {
  const re = Math.abs(value.re) < 1e-4 ? 0 : value.re;
  const im = Math.abs(value.im) < 1e-4 ? 0 : value.im;

  if (im === 0) {
    return re.toFixed(3);
  }

  if (re === 0) {
    return `${im.toFixed(3)}i`;
  }

  const sign = im >= 0 ? '+' : '-';
  return `${re.toFixed(3)} ${sign} ${Math.abs(im).toFixed(3)}i`;
}

function presetState(qubits: number, preset: Preset): Complex[] {
  const state = Array.from({ length: 1 << qubits }, () => complex(0));

  if (preset === 'bell') {
    const q = Math.max(2, qubits);
    state[0] = complex(ONE_OVER_SQRT_2);
    state[3 << (q - 2)] = complex(ONE_OVER_SQRT_2);
    return state;
  }

  if (preset === 'ghz') {
    state[0] = complex(ONE_OVER_SQRT_2);
    state[state.length - 1] = complex(ONE_OVER_SQRT_2);
    return state;
  }

  for (let qubit = 0; qubit < qubits; qubit++) {
    const index = 1 << (qubits - 1 - qubit);
    state[index] = complex(1 / Math.sqrt(qubits));
  }
  return state;
}

export function QuantumEntanglementVisualizer() {
  const [qubits, setQubits] = useState(3);
  const [stateVector, setStateVector] = useState<Complex[]>(() => makeZeroState(3));
  const [selectedQubit, setSelectedQubit] = useState(0);
  const [control, setControl] = useState('0');
  const [target, setTarget] = useState('1');
  const [history, setHistory] = useState<string[]>(['Initialized |000⟩']);

  const probabilities = useMemo(() => stateVector.map(magnitudeSquared), [stateVector]);

  const singleQubitEntropy = useMemo(() => {
    return Array.from({ length: qubits }, (_, q) => {
      const rho = reducedDensityOneQubit(stateVector, qubits, q);
      return entropyFromEigenvalues(eigenvalues2x2(rho));
    });
  }, [qubits, stateVector]);

  const pairMutualInformation = useMemo(() => {
    const values: { pair: string; score: number }[] = [];

    for (let i = 0; i < qubits; i++) {
      for (let j = i + 1; j < qubits; j++) {
        const rhoAB = reducedDensityTwoQubits(stateVector, qubits, i, j);
        const entropyA = singleQubitEntropy[i];
        const entropyB = singleQubitEntropy[j];
        const entropyAB = entropyFromEigenvalues(jacobiEigenvalues4x4(rhoAB));
        values.push({
          pair: `q${i}-q${j}`,
          score: Math.max(0, entropyA + entropyB - entropyAB),
        });
      }
    }

    return values;
  }, [qubits, singleQubitEntropy, stateVector]);

  const setPreset = (preset: Preset) => {
    setStateVector(presetState(qubits, preset));
    setHistory([`Preset loaded: ${preset.toUpperCase()}`]);
  };

  const applyGate = (gate: 'H' | 'X' | 'Z') => {
    setStateVector(current => applySingleQubitGate(current, qubits, selectedQubit, gate));
    setHistory(current => [`${gate} on q${selectedQubit}`, ...current].slice(0, 12));
  };

  const handleCnot = () => {
    const c = Number(control);
    const t = Number(target);

    if (Number.isNaN(c) || Number.isNaN(t) || c < 0 || t < 0 || c >= qubits || t >= qubits || c === t) {
      return;
    }

    setStateVector(current => applyCnot(current, qubits, c, t));
    setHistory(current => [`CNOT q${c} → q${t}`, ...current].slice(0, 12));
  };

  const handleQubitCount = (count: number) => {
    setQubits(count);
    setSelectedQubit(0);
    setControl('0');
    setTarget(count > 1 ? '1' : '0');
    setStateVector(makeZeroState(count));
    setHistory([`Resized system to ${count} qubits`]);
  };

  return (
    <div className="space-y-6 text-white">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h2 className="flex items-center gap-2 text-2xl font-semibold">
            <Atom className="w-6 h-6 text-cyan-300" />
            Quantum Entanglement Studio
          </h2>
          <p className="text-purple-200 mt-1">
            Build multi-qubit states and inspect entanglement using entropy and pairwise mutual information.
          </p>
        </div>
        <Button onClick={() => handleQubitCount(qubits)} variant="outline" className="flex items-center gap-2">
          <RefreshCw className="w-4 h-4" />
          Reset State
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white/5 border border-white/20 rounded-lg p-4 space-y-3">
          <p className="text-sm text-purple-200">1) Choose number of qubits</p>
          <div className="flex gap-2 flex-wrap">
            {[2, 3, 4].map(count => (
              <Button
                key={count}
                onClick={() => handleQubitCount(count)}
                variant={qubits === count ? 'default' : 'outline'}
                size="sm"
              >
                {count} qubits
              </Button>
            ))}
          </div>

          <p className="text-sm text-purple-200 pt-2">2) Load canonical entangled states</p>
          <div className="flex gap-2 flex-wrap">
            <Button size="sm" variant="secondary" onClick={() => setPreset('bell')}>Bell</Button>
            <Button size="sm" variant="secondary" onClick={() => setPreset('ghz')}>GHZ</Button>
            <Button size="sm" variant="secondary" onClick={() => setPreset('w')}>W</Button>
          </div>
        </div>

        <div className="bg-white/5 border border-white/20 rounded-lg p-4 space-y-3">
          <p className="text-sm text-purple-200">3) Apply single-qubit gates</p>
          <div className="flex gap-2 items-center">
            <span className="text-sm">Target:</span>
            <select
              className="bg-slate-900 border border-white/20 rounded px-2 py-1"
              value={selectedQubit}
              onChange={(e) => setSelectedQubit(Number(e.target.value))}
            >
              {Array.from({ length: qubits }, (_, q) => (
                <option key={q} value={q}>{`q${q}`}</option>
              ))}
            </select>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button size="sm" onClick={() => applyGate('H')}>Hadamard (H)</Button>
            <Button size="sm" onClick={() => applyGate('X')}>Pauli-X</Button>
            <Button size="sm" onClick={() => applyGate('Z')}>Pauli-Z</Button>
          </div>
        </div>

        <div className="bg-white/5 border border-white/20 rounded-lg p-4 space-y-3">
          <p className="text-sm text-purple-200">4) Entangle with CNOT</p>
          <div className="flex gap-2 items-center">
            <Input value={control} onChange={(e) => setControl(e.target.value)} className="w-20 bg-white/10 border-white/20" />
            <span>→</span>
            <Input value={target} onChange={(e) => setTarget(e.target.value)} className="w-20 bg-white/10 border-white/20" />
            <Button size="sm" onClick={handleCnot}>Apply</Button>
          </div>
          <p className="text-xs text-purple-300">Qubit indices start at 0.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="bg-white/5 border border-white/20 rounded-lg p-4">
          <h3 className="font-semibold mb-3">State Vector (amplitude + probability)</h3>
          <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
            {stateVector.map((amplitude, index) => {
              const probability = probabilities[index];
              if (probability < 0.0001) {
                return null;
              }
              return (
                <div key={index}>
                  <div className="flex justify-between text-sm mb-1">
                    <span>|{indexToBitString(index, qubits)}⟩ = {formatComplex(amplitude)}</span>
                    <span>{(probability * 100).toFixed(1)}%</span>
                  </div>
                  <div className="h-2 bg-slate-800 rounded overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-cyan-400 to-violet-500" style={{ width: `${Math.min(100, probability * 100)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white/5 border border-white/20 rounded-lg p-4 space-y-4">
          <div>
            <h3 className="font-semibold mb-2">Single-Qubit Entropy S(qᵢ)</h3>
            <div className="flex flex-wrap gap-2">
              {singleQubitEntropy.map((value, index) => (
                <Badge key={index} variant="secondary" className="text-sm">
                  q{index}: {value.toFixed(3)} bits
                </Badge>
              ))}
            </div>
          </div>

          <div>
            <h3 className="font-semibold mb-2">Pair Correlation I(qᵢ:qⱼ)</h3>
            <div className="flex flex-wrap gap-2">
              {pairMutualInformation.map((entry) => (
                <Badge key={entry.pair} variant="outline" className="text-sm border-cyan-300/40 text-cyan-100">
                  {entry.pair}: {entry.score.toFixed(3)}
                </Badge>
              ))}
            </div>
          </div>

          <div>
            <h3 className="font-semibold mb-2 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-yellow-300" />
              Gate Timeline
            </h3>
            <ol className="text-sm text-purple-100 list-decimal pl-4 space-y-1">
              {history.map((line, idx) => (
                <li key={`${line}-${idx}`}>{line}</li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
