import { useState } from 'react';

import { FieldIcon } from '../../components/icons';

/**
 * The facility's picture and, when there are more, their thumbnails; a
 * thumbnail shows its picture large.
 * @param {{name: string, images: Array<{id: number, url: string}>}} props
 */
export default function FacilityGallery({ name, images }) {
  const [shown, setShown] = useState(0);

  if (images.length === 0) {
    return (
      <div className="flex aspect-[7/4] w-full items-center justify-center rounded-2xl bg-suprafata text-principala/40 ring-1 ring-bordura md:aspect-[12/5]">
        <FieldIcon className="size-12" />
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      <img
        src={(images[shown] ?? images[0]).url}
        alt={name}
        className="aspect-[7/4] w-full rounded-2xl object-cover md:aspect-[12/5]"
      />
      {images.length > 1 && (
        <ul className="flex gap-3">
          {images.map((image, index) => (
            <li key={image.id} className="w-1/5 max-w-36 min-w-0">
              <button
                type="button"
                aria-label={`Imaginea ${index + 1}`}
                aria-pressed={index === shown}
                onClick={() => setShown(index)}
                className={`block w-full overflow-hidden rounded-xl ${
                  index === shown ? 'ring-2 ring-principala' : ''
                }`}
              >
                <img
                  src={image.url}
                  alt=""
                  className="aspect-[2/1] w-full object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
