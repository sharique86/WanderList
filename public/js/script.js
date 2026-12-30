(() => {
  'use strict'

  const forms = document.querySelectorAll('.needs-validation')

  for (const form of forms) {
    form.addEventListener('submit', event => {
      if (!form.checkValidity()) {
        event.preventDefault()
        event.stopPropagation()
      }

      form.classList.add('was-validated');

      for (const control of form.elements) {
        if (control.willValidate) {
          control.setAttribute('aria-invalid', String(!control.validity.valid))
        }
      }
    })

    form.addEventListener('input', event => {
      const control = event.target
      if (control.willValidate && control.hasAttribute('aria-invalid')) {
        control.setAttribute('aria-invalid', String(!control.validity.valid))
      }
    })
  }
})()
const taxToggle = document.getElementById("tax-toggle");
if (taxToggle) {
  const basePrices = document.querySelectorAll("[data-base-price]");
  const taxPrices = document.querySelectorAll("[data-tax-price]");
  const showTax = () => {
    for (const price of basePrices) price.hidden = taxToggle.checked;
    for (const price of taxPrices) price.hidden = !taxToggle.checked;
  };
  taxToggle.addEventListener("change", showTax);
  showTax();
}
