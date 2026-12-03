import { useEffect, useMemo, useRef, useState } from "react";

const DEFAULT_ACCESSIBILITY = { contrast: false, focus: false, textSize: "standard" };

function readAccessibilityPreferences() {
  try {
    const saved = JSON.parse(window.localStorage.getItem("decathlon-accessibility") || "null");
    return saved && typeof saved === "object"
      ? {
          contrast: Boolean(saved.contrast),
          focus: Boolean(saved.focus),
          textSize: ["standard", "large", "largest"].includes(saved.textSize) ? saved.textSize : "standard"
        }
      : DEFAULT_ACCESSIBILITY;
  } catch {
    return DEFAULT_ACCESSIBILITY;
  }
}

function formatPrice(price) {
  return new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" }).format(price);
}

function App() {
  const [products, setProducts] = useState([]);
  const [activeProductId, setActiveProductId] = useState("");
  const [loadingError, setLoadingError] = useState("");
  const [audienceLevel, setAudienceLevel] = useState("beginner");
  const [selectedFocus, setSelectedFocus] = useState("");
  const [rideId, setRideId] = useState("gravel");
  const [sockSize, setSockSize] = useState("");
  const [packCount, setPackCount] = useState(1);
  const [frameSize, setFrameSize] = useState("");
  const [shoeSize, setShoeSize] = useState("");
  const [sizeMessage, setSizeMessage] = useState("");
  const [bag, setBag] = useState([]);
  const [bagStage, setBagStage] = useState("bag");
  const [orderReceipt, setOrderReceipt] = useState(null);
  const [checkoutError, setCheckoutError] = useState("");
  const [placingOrder, setPlacingOrder] = useState(false);
  const [workshopOpen, setWorkshopOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [accessibility, setAccessibility] = useState(readAccessibilityPreferences);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const bagDialogRef = useRef(null);
  const workshopDialogRef = useRef(null);

  const activeProduct = products.find((product) => product.id === activeProductId) || null;
  const isBike = activeProduct?.type === "bike";
  const focusOption = activeProduct?.focusOptions.find((option) => option.value === selectedFocus)
    || activeProduct?.focusOptions[0];
  const bagCount = bag.reduce((count, item) => count + item.quantity, 0);
  const bagSubtotal = bag.reduce((total, item) => total + (item.unitPrice === null ? 0 : item.unitPrice * item.quantity), 0);
  const bagHasUnpricedItems = bag.some((item) => item.unitPrice === null);
  const selectedRide = activeProduct?.type === "bike" ? activeProduct.rides[rideId] : null;

  const adaptiveDescription = useMemo(() => {
    if (!activeProduct || !focusOption) return "";
    const audienceCopy = activeProduct.audienceCopy?.[audienceLevel] || activeProduct.simpleDescription;
    const focusCopy = activeProduct.focusCopy?.[focusOption.value] || "";
    return `${audienceCopy} ${focusCopy}`.trim();
  }, [activeProduct, audienceLevel, focusOption]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/products")
      .then((response) => {
        if (!response.ok) throw new Error("The Java product service is unavailable.");
        return response.json();
      })
      .then((data) => {
        if (cancelled) return;
        const list = Array.isArray(data.products) ? data.products : [];
        if (!list.length) throw new Error("The product catalog is empty.");
        setProducts(list);
        setActiveProductId(list[0].id);
        setSockSize(list[0].sizes?.[0] || "");
        setFrameSize(list.find((product) => product.type === "bike")?.frameSizes?.[0] || "");
      })
      .catch(() => {
        if (!cancelled) setLoadingError("Start the Java service to load products. See README.md for the two start commands.");
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    document.body.classList.toggle("high-contrast", accessibility.contrast);
    document.body.classList.toggle("focus-view", accessibility.focus);
    document.documentElement.dataset.textSize = accessibility.textSize;
    try { window.localStorage.setItem("decathlon-accessibility", JSON.stringify(accessibility)); } catch { /* Optional preference storage. */ }
  }, [accessibility]);

  useEffect(() => {
    document.body.dataset.productType = activeProduct?.type || "";
    window.speechSynthesis?.cancel();
    setIsSpeaking(false);
  }, [activeProductId]);

  useEffect(() => {
    if (workshopOpen) workshopDialogRef.current?.showModal();
    else if (workshopDialogRef.current?.open) workshopDialogRef.current.close();
  }, [workshopOpen]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(""), 2400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function addToBag(item) {
    setBag((previous) => {
      const existing = previous.find((entry) => entry.key === item.key);
      return existing
        ? previous.map((entry) => entry.key === item.key ? { ...entry, quantity: entry.quantity + item.quantity } : entry)
        : [...previous, item];
    });
    setToast(`${item.name} added to your bag.`);
  }

  function addSelectedProduct() {
    if (!activeProduct) return;
    if (activeProduct.type === "socks") {
      addToBag({
        key: `${activeProduct.id}:${sockSize}`,
        productId: activeProduct.id,
        name: activeProduct.name,
        variant: `3-pair pack · size ${sockSize}`,
        unitPrice: activeProduct.price,
        quantity: Number(packCount)
      });
    } else {
      addToBag({
        key: `${activeProduct.id}:${frameSize}`,
        productId: activeProduct.id,
        name: activeProduct.name,
        variant: `Frame size ${frameSize}`,
        unitPrice: activeProduct.price,
        quantity: 1
      });
    }
  }

  function addAccessory(name) {
    addToBag({
      key: `accessory:${name}`,
      productId: "accessory",
      name,
      variant: "Ride recommendation",
      unitPrice: null,
      quantity: 1
    });
  }

  function openBag() {
    setBagStage("bag");
    setOrderReceipt(null);
    bagDialogRef.current?.showModal();
  }

  function closeBag() {
    if (bagDialogRef.current?.open) bagDialogRef.current.close();
  }

  function updateBagItem(key, action) {
    setBag((previous) => previous.flatMap((item) => {
      if (item.key !== key) return [item];
      if (action === "remove") return [];
      const quantity = item.quantity + (action === "increase" ? 1 : -1);
      return quantity > 0 ? [{ ...item, quantity }] : [];
    }));
  }

  function findSockSize(event) {
    event.preventDefault();
    const match = activeProduct?.sizeGuide?.find((range) => Number(shoeSize) >= range.min && Number(shoeSize) <= range.max);
    if (!match) {
      setSizeMessage("Enter a shoe size between 35 and 50.");
      return;
    }
    setSockSize(match.label);
    setSizeMessage(`Your suggested sock size is ${match.label}.`);
  }

  function toggleSpeech() {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(`${activeProduct.name}. ${adaptiveDescription}`);
    utterance.lang = "en-US";
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }

  async function placeDemoOrder(event) {
    event.preventDefault();
    setPlacingOrder(true);
    setCheckoutError("");
    const formData = new FormData(event.currentTarget);
    const request = {
      customer: {
        fullName: formData.get("name"),
        email: formData.get("email"),
        address: formData.get("address"),
        city: formData.get("city"),
        postalCode: formData.get("postal")
      },
      items: bag.map(({ productId, name, variant, quantity }) => ({ productId, name, variant, quantity }))
    };

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "The order could not be created. Check the Java service and try again.");
      setOrderReceipt(data);
      setBag([]);
      setBagStage("complete");
    } catch (error) {
      setCheckoutError(error.message || "The Java service could not be reached.");
    } finally {
      setPlacingOrder(false);
    }
  }

  function chooseProduct(product) {
    setActiveProductId(product.id);
    setSelectedFocus("");
    setSizeMessage("");
    if (product.type === "bike") setRideId("gravel");
  }

  function toggleAccessibility(setting) {
    setAccessibility((current) => ({ ...current, [setting]: !current[setting] }));
  }

  return (
    <>
      <a className="skip-link" href="#product-picker-title">Skip to product details</a>
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Decathlon Smart Description home">
          <span className="brand-mark" aria-hidden="true">D</span><span className="brand-name">DECATHLON</span>
        </a>
        <p className="topbar-caption">SMART PRODUCT DESCRIPTION</p>
        <button className="bag-button" type="button" onClick={openBag} aria-label={`Shopping bag, ${bagCount} items`} aria-haspopup="dialog">
          <span aria-hidden="true">Bag</span><span className="bag-count">{bagCount}</span>
        </button>
      </header>

      <main id="top">
        <section className="intro" aria-labelledby="page-title">
          <p className="eyebrow"><span className="eyebrow-dot" /> THE CAMELEON PRODUCT PAGE</p>
          <h1 id="page-title">Different sports.<br /><span>Different kinds of help.</span></h1>
          <p className="intro-copy">A simple pair of tennis socks and a technical gravel bike should not share the same product page. Choose one and see the experience adapt.</p>
        </section>

        <section className="accessibility-bar" aria-label="Accessibility options">
          <div className="accessibility-copy"><p className="eyebrow">LEVEL 3 · ACCESSIBILITY</p><p>Choose how this page feels to use.</p></div>
          <div className="accessibility-controls">
            <button className="accessibility-button" type="button" aria-pressed={accessibility.contrast} onClick={() => toggleAccessibility("contrast")}>High contrast</button>
            <button className="accessibility-button" type="button" aria-pressed={accessibility.focus} onClick={() => toggleAccessibility("focus")}>Focus view</button>
            <label className="text-size-control" htmlFor="text-size">Text size
              <select id="text-size" value={accessibility.textSize} onChange={(event) => setAccessibility((current) => ({ ...current, textSize: event.target.value }))}>
                <option value="standard">Standard</option><option value="large">Large</option><option value="largest">Largest</option>
              </select>
            </label>
          </div>
          <span className="screen-reader-only" role="status" aria-live="polite">{`Contrast ${accessibility.contrast ? "on" : "off"}, focus view ${accessibility.focus ? "on" : "off"}, text ${accessibility.textSize}.`}</span>
        </section>

        <section className="product-area" aria-labelledby="product-picker-title">
          <div className="section-heading"><div><p className="eyebrow">ONE PAGE, TWO WORLDS</p><h2 id="product-picker-title">Choose a product</h2></div><p className="level-label"><span>LEVEL 1</span> Adaptive product layout</p></div>
          {products.length > 0 && <div className="product-switcher" role="group" aria-label="Choose a product">
            {products.map((product, index) => <button className="product-choice" type="button" key={product.id} aria-pressed={product.id === activeProductId} aria-controls="product-panel" onClick={() => chooseProduct(product)}>
              <span className="choice-index">0{index + 1}</span><span className="choice-copy"><strong>{product.name}</strong><small>{product.categoryLabel}</small></span><span className="choice-arrow" aria-hidden="true">↗</span>
            </button>)}
          </div>}
          {loadingError && <p className="load-status" role="alert">{loadingError}</p>}
          {!loadingError && !activeProduct && <p className="load-status" role="status">Loading products…</p>}

          {activeProduct && <article className={`product-panel ${isBike ? "product-panel--bike" : ""}`} id="product-panel">
            <div className={`product-visual ${isBike ? "product-visual--bike" : "product-visual--socks"}`}>
              <span className="visual-label">{activeProduct.visualLabel}</span>
              <img src={`/${activeProduct.image}`} alt={activeProduct.imageAlt} />
              <div className="visual-caption"><span>SPORT, MADE SIMPLE</span><span>0{products.indexOf(activeProduct) + 1} / 0{products.length}</span></div>
            </div>
            <div className="product-info">
              <div className="product-meta"><span>{activeProduct.brand}</span><span className="category-pill">{activeProduct.categoryLabel}</span></div>
              <h2 className="product-name">{activeProduct.name}</h2>
              <div className="adaptive-description">
                <div className="adaptive-heading"><div><p className="eyebrow">LEVEL 4 · ADAPTIVE DESCRIPTION</p><span className="engine-label">Context engine · updates live</span></div>
                  <button className="listen-button" type="button" aria-pressed={isSpeaking} onClick={toggleSpeech}><span aria-hidden="true">{isSpeaking ? "■" : "▶"}</span> {isSpeaking ? "Stop audio" : "Listen"}</button>
                </div>
                <div className="adaptive-controls">
                  <label className="field-group" htmlFor="audience-select"><span>Experience level</span><select id="audience-select" value={audienceLevel} onChange={(event) => setAudienceLevel(event.target.value)}>
                    <option value="beginner">New to this sport</option><option value="regular">Regular participant</option><option value="expert">Technical expert</option>
                  </select></label>
                  <label className="field-group" htmlFor="focus-select"><span>What matters most?</span><select id="focus-select" value={focusOption?.value || ""} onChange={(event) => setSelectedFocus(event.target.value)}>
                    {activeProduct.focusOptions.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}
                  </select></label>
                </div>
                <p className="product-description" aria-live="polite" aria-atomic="true">{adaptiveDescription}</p>
                <p className="adaptive-context">Tailored for {audienceLevel === "beginner" ? "someone new to the sport" : audienceLevel === "regular" ? "a regular participant" : "a technical expert"} · Focus: {focusOption?.label}</p>
                <details className="engine-details"><summary>How is this tailored?</summary><p>The Java product service supplies product facts. The on-page context engine adapts the explanation to your level and priority.</p></details>
              </div>
              <div className="feature-chips">{activeProduct.features.map((feature) => <span key={feature}>{feature}</span>)}</div>

              {isBike ? <div className="spec-grid spec-grid--bike" aria-label="Gravel bike technical details">
                <div className="spec-item"><span>FRAME &amp; GEOMETRY</span><strong>{activeProduct.frame}</strong><small>Comfortable, versatile gravel fit</small></div>
                <div className="spec-item"><span>FORK</span><strong>{activeProduct.fork}</strong></div>
                <div className="spec-item"><span>DRIVETRAIN</span><strong>{activeProduct.drivetrain}</strong></div>
                <div className="spec-item"><span>BRAKING</span><strong>{activeProduct.brakes}</strong></div>
                <div className="spec-item"><span>TYRES</span><strong>{activeProduct.tyres}</strong><small>Accepts up to {activeProduct.maximumTyre}</small></div>
                <div className="spec-item"><span>WEIGHT</span><strong>{activeProduct.weight}</strong></div>
                <div className="spec-item spec-item--wide workshop-spec"><span>WORKSHOP</span><strong>Check local availability</strong><button className="text-button" type="button" onClick={() => setWorkshopOpen(true)}>Ask about a service <span aria-hidden="true">↗</span></button></div>
              </div> : <div className="spec-grid spec-grid--socks" aria-label="Sock details">
                <div className="spec-item"><span>IN THE PACK</span><strong>3 pairs</strong></div><div className="spec-item"><span>REINFORCEMENT</span><strong>Heel · toes · sole</strong></div><div className="spec-item spec-item--wide"><span>COMPOSITION</span><strong>{activeProduct.composition}</strong></div>
              </div>}

              {isBike ? <div className="option-row option-row--bike"><label className="field-group" htmlFor="frame-size"><span>Frame size</span><select id="frame-size" value={frameSize} onChange={(event) => setFrameSize(event.target.value)}>{activeProduct.frameSizes.map((size) => <option value={size} key={size}>{size}</option>)}</select></label><p className="size-helper">{activeProduct.sizeNote}</p></div>
                : <div className="option-row"><label className="field-group" htmlFor="sock-size"><span>Sock size</span><select id="sock-size" value={sockSize} onChange={(event) => setSockSize(event.target.value)}>{activeProduct.sizes.map((size) => <option value={size} key={size}>{size}</option>)}</select></label><label className="field-group field-group--small" htmlFor="pack-count"><span>3-pair packs</span><select id="pack-count" value={packCount} onChange={(event) => setPackCount(Number(event.target.value))}><option value={1}>1 pack</option><option value={2}>2 packs</option><option value={3}>3 packs</option></select></label><span className="size-helper">Need help? Use the size finder below.</span></div>}

              <div className="purchase-row"><div className="price-block"><span className="price-label">{isBike ? "Reference price" : "Selected packs total"}</span><strong>{formatPrice(activeProduct.price * (isBike ? 1 : Number(packCount)))}</strong><small>{activeProduct.priceNote}</small></div><button className="primary-button add-button" type="button" onClick={addSelectedProduct}>Add to bag <span aria-hidden="true">→</span></button></div>
            </div>
          </article>}
        </section>

        {activeProduct && <section className="smart-section" aria-labelledby="smart-title" aria-live="polite">
          <div className="section-heading smart-heading"><div><p className="eyebrow">HELP THAT FITS THE SPORT</p><h2 id="smart-title">A smarter way to choose</h2></div><p className="level-label"><span>LEVEL 2</span> Useful, contextual experiences</p></div>
          {activeProduct.type === "socks" ? <div className="guide-card">
            <div className="guide-icon" aria-hidden="true">⌁</div><div className="guide-copy"><p className="eyebrow">SMART SIZE GUIDE</p><h3>Find the fit in a few seconds.</h3><p>Enter your usual European shoe size and we’ll match it to the sock size range.</p></div>
            <form className="guide-form" onSubmit={findSockSize}><label htmlFor="shoe-size">Your shoe size (EU)</label><div className="input-action"><input id="shoe-size" name="shoe-size" type="number" min="35" max="50" step="0.5" inputMode="decimal" placeholder="e.g. 40" value={shoeSize} onChange={(event) => setShoeSize(event.target.value)} required /><button className="primary-button" type="submit">Find my size <span aria-hidden="true">→</span></button></div><p className="form-result" role="status">{sizeMessage || `Sizes available: ${activeProduct.sizes.join(" · ")}`}</p></form>
          </div> : <div className="ride-planner">
            <div className="ride-intro"><p className="eyebrow">YOUR NEXT RIDE</p><h3>Choose a route. Get a useful kit.</h3><p>Recommendations follow the kind of ride you are planning.</p><div className="ride-select-group"><label className="field-group" htmlFor="ride-select"><span>Ride style</span><select id="ride-select" value={rideId} onChange={(event) => setRideId(event.target.value)}>{Object.entries(activeProduct.rides).map(([id, ride]) => <option value={id} key={id}>{ride.label}</option>)}</select></label></div></div>
            <div className="ride-story"><span className="ride-number">RIDE NOTE / 0{Object.keys(activeProduct.rides).indexOf(rideId) + 1}</span><h4>{selectedRide.title}</h4><p>{selectedRide.description}</p><div className="recommendation-heading"><span>USEFUL ADD-ONS</span><span>Picked for this ride</span></div><div className="accessory-list">{selectedRide.accessories.map((accessory) => <article className="accessory-card" key={accessory.name}><span className="accessory-icon" aria-hidden="true">＋</span><div><h5>{accessory.name}</h5><p>{accessory.reason}</p></div><button className="add-idea" type="button" onClick={() => addAccessory(accessory.name)}>Add</button></article>)}</div></div>
          </div>}
        </section>}

        {isBike && <section className="care-section" aria-labelledby="care-title"><div className="care-intro"><p className="eyebrow">KEEP IT ROLLING</p><h2 id="care-title">A little care goes a long way.</h2><p>Good maintenance keeps your bike ready for more rides and can help you repair a part instead of replacing the whole bike.</p></div><div className="care-grid">
          <article className="care-card"><span className="care-icon" aria-hidden="true">01</span><h3>After the ride</h3><p>Wipe away mud and dust. Clean and lubricate the chain when needed, then store the bike somewhere dry.</p></article>
          <article className="care-card"><span className="care-icon" aria-hidden="true">02</span><h3>Before you set off</h3><p>Check tyre pressure and make sure the brakes work well, especially after a rough or wet ride.</p></article>
          <article className="care-card care-card--accent"><span className="care-icon" aria-hidden="true">03</span><h3>Repair, then ride again</h3><p>For a repair or a workshop check, ask your local Decathlon store what services are available.</p><button className="text-button" type="button" onClick={() => setWorkshopOpen(true)}>About workshop availability <span aria-hidden="true">↗</span></button></article>
        </div></section>}

        <section className="challenge-note" aria-label="Project goals"><div className="challenge-note-mark" aria-hidden="true">✳</div><div><p className="eyebrow">BUILT FOR THE CHALLENGE</p><p>Variable geometry for the product. A more useful experience for the athlete.</p></div><div className="challenge-tags"><span>SMART FIT</span><span>RIDE KIT</span><span>REPAIRABILITY</span></div></section>
      </main>

      <footer className="footer"><a className="brand brand--footer" href="#top"><span className="brand-mark" aria-hidden="true">D</span><span className="brand-name">DECATHLON</span></a><p>React + Java · Smart Description challenge</p></footer>
      <div className={`toast ${toast ? "toast--visible" : ""}`} role="status" aria-live="polite">{toast}</div>

      <dialog className="bag-dialog" ref={bagDialogRef} aria-labelledby="bag-dialog-title" onClick={(event) => { if (event.target === event.currentTarget) closeBag(); }} onClose={() => setBagStage("bag")}>
        <div className="bag-dialog-content">
          {bagStage === "complete" ? <>
            <div className="bag-dialog-heading"><div><p className="eyebrow">DEMO CHECKOUT</p><h2 id="bag-dialog-title">Order confirmed</h2></div><button className="dialog-close" type="button" onClick={closeBag} aria-label="Close shopping bag">×</button></div>
            <div className="checkout-success" role="status"><span className="checkout-success-icon" aria-hidden="true">✓</span><h3>Thanks for trying the demo!</h3><p>Your sample order <strong>{orderReceipt?.reference}</strong> was created by the Java service. Demo total: <strong>{formatPrice(Number(orderReceipt?.total || 0))}</strong>.</p><p>No payment was taken and no real order was sent.</p><button className="primary-button" type="button" onClick={closeBag}>Continue shopping</button></div>
          </> : bagStage === "checkout" ? <>
            <div className="bag-dialog-heading"><div><p className="eyebrow">STATIC DEMO · JAVA API</p><h2 id="bag-dialog-title">Checkout</h2></div><button className="dialog-close" type="button" onClick={closeBag} aria-label="Close shopping bag">×</button></div>
            <p className="checkout-note">This checkout is a demo. It does not take payment or store your personal details.</p>
            <form className="checkout-form" onSubmit={placeDemoOrder}>
              <label className="field-group" htmlFor="checkout-name"><span>Full name</span><input id="checkout-name" name="name" autoComplete="name" required /></label>
              <label className="field-group" htmlFor="checkout-email"><span>Email address</span><input id="checkout-email" name="email" type="email" autoComplete="email" required /></label>
              <label className="field-group checkout-field-wide" htmlFor="checkout-address"><span>Address</span><input id="checkout-address" name="address" autoComplete="street-address" required /></label>
              <label className="field-group" htmlFor="checkout-city"><span>City</span><input id="checkout-city" name="city" autoComplete="address-level2" required /></label>
              <label className="field-group" htmlFor="checkout-postal"><span>Postal code</span><input id="checkout-postal" name="postal" autoComplete="postal-code" required /></label>
              <div className="checkout-summary checkout-field-wide"><span>Estimated demo total</span><strong>{formatPrice(bagSubtotal)}</strong>{bagHasUnpricedItems && <small>Recommended accessories have no reference price and are excluded.</small>}</div>
              {checkoutError && <p className="checkout-error checkout-field-wide" role="alert">{checkoutError}</p>}
              <div className="checkout-actions checkout-field-wide"><button className="secondary-button" type="button" onClick={() => setBagStage("bag")}>Back to bag</button><button className="primary-button" type="submit" disabled={placingOrder}>{placingOrder ? "Creating order…" : <>Place demo order <span aria-hidden="true">→</span></>}</button></div>
            </form>
          </> : <>
            <div className="bag-dialog-heading"><div><p className="eyebrow">YOUR SELECTION</p><h2 id="bag-dialog-title">Shopping bag <span>({bagCount})</span></h2></div><button className="dialog-close" type="button" onClick={closeBag} aria-label="Close shopping bag">×</button></div>
            {bag.length ? <>
              <div className="bag-items">{bag.map((item) => <article className="bag-item" key={item.key}>
                <div className="bag-item-copy"><h3>{item.name}</h3><p>{item.variant}</p>{item.unitPrice === null ? <span className="bag-price-note">Price confirmed in store</span> : <strong>{formatPrice(item.unitPrice * item.quantity)}</strong>}</div>
                <div className="bag-item-controls" aria-label={`Quantity controls for ${item.name}`}><button type="button" onClick={() => updateBagItem(item.key, "decrease")} aria-label={`Remove one ${item.name}`}>−</button><span>{item.quantity}</span><button type="button" onClick={() => updateBagItem(item.key, "increase")} aria-label={`Add one ${item.name}`}>+</button></div>
                <button className="bag-remove" type="button" onClick={() => updateBagItem(item.key, "remove")}>Remove</button>
              </article>)}</div>
              <div className="bag-total"><span>Subtotal</span><strong>{formatPrice(bagSubtotal)}</strong></div>
              {bagHasUnpricedItems && <p className="bag-price-note bag-price-note--summary">Recommended accessories do not have reference prices, so they are excluded from this demo subtotal.</p>}
              <div className="bag-actions"><button className="secondary-button" type="button" onClick={closeBag}>Continue shopping</button><button className="primary-button" type="button" onClick={() => setBagStage("checkout")}>Checkout <span aria-hidden="true">→</span></button></div>
            </> : <div className="bag-empty"><span aria-hidden="true">🛍</span><h3>Your bag is empty</h3><p>Add a product or a recommended accessory and it will appear here.</p><button className="primary-button" type="button" onClick={closeBag}>Continue shopping</button></div>}
          </>}
        </div>
      </dialog>

      <dialog className="workshop-dialog" ref={workshopDialogRef} aria-labelledby="dialog-title" onClick={(event) => { if (event.target === event.currentTarget) setWorkshopOpen(false); }} onClose={() => setWorkshopOpen(false)}>
        <form method="dialog"><button className="dialog-close" aria-label="Close">×</button><p className="eyebrow">LOCAL WORKSHOP</p><h2 id="dialog-title">Check before you visit</h2><p>Workshop services and appointment slots vary by store. Contact your local Decathlon workshop to confirm what they can repair and when they are available.</p><button className="primary-button dialog-done">Got it</button></form>
      </dialog>
    </>
  );
}

export default App;
