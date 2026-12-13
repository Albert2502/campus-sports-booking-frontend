const STEPS = ['Selecție', 'Plată', 'Confirmare'];

/**
 * The three steps of the booking flow (Figma 04).
 * @param {{current: (1|2|3)}} props
 */
export default function StepIndicator({ current }) {
  return (
    <div className="flex flex-col gap-3">
      <ol className="flex justify-between text-sm font-bold">
        {STEPS.map((label, index) => (
          <li
            key={label}
            aria-current={index + 1 === current ? 'step' : undefined}
            className={
              index + 1 === current ? 'text-principala' : 'text-text-secundar'
            }
          >
            {index + 1} {label}
          </li>
        ))}
      </ol>
      <p className="text-sm text-text-secundar">Pasul {current} din 3</p>
    </div>
  );
}
