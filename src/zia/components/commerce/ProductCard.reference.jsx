"use client";
// REFERENCE implementation of the card contract. Lovable's ProductCard.tsx must expose exactly these hooks;
// port its styling into this shape (or copy these attributes/hooks into the ported card).
import { useRef, useState } from "react";
import { useAdaptiveState } from "../../hooks/useAdaptiveState.js";
import { useCardMorph } from "../../hooks/useCardMorph.js";
import { trackUI } from "../../lib/uiEvents.js";

export function ProductCard({ product }) {
  const ref = useRef(null);
  const adaptive = useAdaptiveState(product.id); // driven ONLY by the engine's gate (never in static mode)
  const [manual, setManual] = useState(false); // user-initiated: available in BOTH study arms
  const open = adaptive === "expanded" || manual;
  useCardMorph(ref, product.id, open);

  const close = () => {
    setManual(false);
    trackUI("details_dismiss", { cardId: product.id }); // engine closes + suppresses this card
  };

  return (
    <article
      ref={ref}
      data-aoi-type="product-card"
      data-aoi-id={product.id}
      data-aoi-group={product.category}
      className="relative flex flex-col rounded-2xl"
    >
      <div className="relative aspect-square overflow-hidden rounded-xl" data-morph="media">
        <img data-morph="image" src={product.image} alt={product.name} className="h-full w-full object-cover" />
        {/* overlay panel: absolutely positioned, never in flow → card bounding box cannot change */}
        <div
          data-morph="panel"
          data-aoi-type="product-details"
          data-aoi-id={`${product.id}-details`}
          aria-hidden={!open}
          className="invisible absolute inset-x-0 bottom-0 bg-white/95 p-3 text-xs opacity-0"
        >
          <p data-morph="row">{product.shortDescription}</p>
          <p data-morph="row">Rating {product.rating} ({product.reviewCount})</p>
          <p data-morph="row">{product.stockStatus}</p>
          {open && <button onClick={close} className="mt-2 underline">Close</button>}
        </div>
      </div>
      <h3 data-aoi-part="title">{product.name}</h3>
      <span data-aoi-part="price">${product.price}</span>
      <button
        aria-expanded={open}
        onClick={() => {
          setManual(true);
          trackUI("details_open", { cardId: product.id, source: "manual" });
        }}
        className="text-xs underline"
      >
        Details
      </button>
    </article>
  );
}
