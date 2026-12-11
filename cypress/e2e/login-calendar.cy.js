// Runs against the real API with the demo data (`npm run db:demo` in the
// backend), so the names and prices below come from db/seed.sql.
describe('Autentificare și calendar', () => {
  it('studentul se autentifică și alege un interval liber', () => {
    cy.visit('/');
    cy.location('pathname').should('eq', '/login');
    cy.contains('button', 'Autentificare');

    cy.get('input[type="email"]').type('ana@campus.test');
    cy.get('input[type="password"]').type('parola123', { log: false });
    cy.contains('button', 'Autentificare').click();

    cy.contains('Bun venit, Ana!');
    cy.contains('Cont activ');

    cy.contains('a', 'Închiriază un teren').click();
    cy.location('pathname').should('eq', '/calendar');
    cy.contains('h2', 'Filtre');

    cy.contains('button', 'Fotbal').click();
    // The strip starts today; the second day is tomorrow, which still has
    // every slot in the future.
    cy.get('[role="group"][aria-label="Ziua"] button').eq(1).click();
    cy.contains('h3', 'Teren fotbal sintetic');

    cy.get('button[aria-label$=", liber"]').first().click();
    cy.get('button[aria-label$=", selectat"]').should('have.length', 1);
    cy.contains('60 lei / oră');
    cy.contains('a', 'Continuă').should('be.visible');

    cy.contains('button', 'Ieșire').click();
    cy.location('pathname').should('eq', '/login');
  });
});
