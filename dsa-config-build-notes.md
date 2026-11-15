# DSA Configuration Build Notes

Built from dsa-config-design-prompt.md · DesignOS build 984721e

## HOW TO REACH EACH STATE

### Price expired state
1. Open the Presenter panel (bottom tab)
2. In the Simulate section, select "Price expired"
3. The commit button changes to "Refresh Price"
4. All freshness indicators turn red (expired)
5. As-of dates show "EXPIRED - was 2026-10-20"
6. Click the refresh button to see the new price

### Validation failure state
1. Open the Presenter panel
2. In the Simulate section, select "Validation failure"
3. All validation badges change from "Valid" to "Pending"
4. The validation service is shown as timed out
5. Retry does not create a duplicate validation request

### Auto-change state
1. Open the Presenter panel
2. In the Simulate section, select "Auto-change"
3. The bill-of-materials row for memory-1 highlights (yellow background)
4. An auto-change explanation appears below the changed line
5. The explanation shows what changed, why, and the previous selection
6. A "Revert" button is available to undo the change

### Stale configuration state
1. Open the Presenter panel
2. In the Simulate section, select "Stale configuration"
3. All as-of dates show "As of 2026-10-15 (3 days old)"
4. All freshness indicators turn yellow (stale)
5. The system flags that prices may have moved

### Deal-context pricing state
1. Open the Presenter panel
2. In the Simulate section, select "Deal-context pricing"
3. The running total shows "$7,450.00 (Deal Price)" in green
4. The price reflects opportunity, volume, and segment context
5. Contingency information shows the specific opportunity and tier

### Price freshness warning state
1. Open the Presenter panel
2. In the Simulate section, select "Price freshness warning"
3. All freshness indicators turn yellow (stale)
4. A warning appears in the running total: "⚠ Price has changed. Refresh before committing."
5. The system recommends refreshing before commit

### Permission-denied state (buyer without access)
1. Open the Presenter panel
2. In the View as section, select "Buyer"
3. The UI shows what a buyer would see if they arrived
4. A permission-denied message indicates configuration requires seller access
5. No route to self-serve is shown (A-02 not confirmed)

### Reduced motion state
1. Open the Presenter panel
2. In the Access section, select "Reduced motion"
3. All transitions and animations stop
4. Changes happen instantly without motion
5. The skeleton loading animation is disabled

### More contrast state
1. Open the Presenter panel
2. In the Access section, select "More contrast"
3. Text colors become stronger (black on light, white on dark)
4. Borders become more visible
5. Focus indicators are enhanced

## WHAT IS SIMULATED

The following services and interactions are simulated in this build:

- **Configuration engine validation**: The validate button simulates a 1.5-second validation request and updates badges
- **Pricing engine**: Deal-context pricing is simulated through the presenter simulation
- **Price freshness**: Freshness indicators and as-of dates are simulated
- **Auto-change logic**: The system auto-changing dependent options is simulated
- **VA (conversational) panel**: The assistant responses are simulated with contextual answers based on the configuration state
- **Availability data**: Component-level lead time and quantity available are simulated
- **Product name persistence**: The editable product name demonstrates persistence across the session

Nothing in this build reached a real system. All data is mock data for demonstration purposes.

## REQUIRES

The following capabilities are required for this experience to be real:

- **[option metadata in BOM rules]**: Option distinction data (why one 16GB RDIMM differs from another) must exist in the BOM rules. If false, sellers choose blindly as today (A-01).

- **[buyer identity in configuration tools]**: A buyer identity must be granted access to configuration tools. If false, buyer remains dependent on a seller for every configuration act (A-02).

- **[AMDV-DSA integration]**: AMDV data must be programmatically surfaced inside DSA/DSC. If false, seller continues to copy-paste from a separate system (A-03).

- **[agent-access position]**: Dell's PunchOut and API terms must permit agentic callers. If false, GSF-08 cannot be delivered until the contract question is answered (A-04).

- **[a documented design-review checkpoint in the Rack Elevation delivery plan]**: "Design input to follow" must mean before the feature reaches any tester-facing environment. If false, GSF-09 cannot be delivered in time (A-05).

- **[pricing engine API at configuration]**: The pricing engine (Smart Price / corridor) must surface deal-context pricing at configuration time. If false, self-serve continues to be defeated by pricing opacity (A-06).

- **[consent position]**: Consent position required for using Live Optics data to size workloads.

- **[Live Optics integration]**: Integration required to surface Live Optics sizing data in the configuration experience.

- **[ATP at quote time]**: Available-to-promise must reach the commerce layer at quote time for accurate delivery commitments.

- **[feedback routing]**: Routing required for AI-generated recommendation feedback to a review queue.

- **[design system]**: A Dell design system must be attached. No design system is attached to this prompt, so the build makes deliberate choices and marks what it extends.

## THE RECORD

- **Option distinction display**: specified, implemented, not assessed
- **Validation error with guidance**: specified, implemented, not assessed
- **Auto-change explanation**: specified, implemented, not assessed
- **Price freshness indicators**: specified, implemented, not assessed
- **Deal-context pricing display**: specified, implemented, not assessed
- **Component-level lead time visibility**: specified, implemented, not assessed
- **Product name persistence**: specified, implemented, not assessed
- **Group identity indicator**: specified, implemented, not assessed
- **VA panel with contextual responses**: specified, implemented, not assessed
- **Presenter component configuration**: specified, implemented, not assessed
- **Theme switching (light/dark)**: specified, implemented, not assessed
- **Accessibility (reduced motion, more contrast)**: specified, implemented, not assessed
- **BOM line with origin, validation, freshness**: specified, implemented, not assessed
- **Attach recommendations with reasons**: specified, implemented, not assessed
- **Validation summary with completeness**: specified, implemented, not assessed
- **Running total with freshness and contingency**: specified, implemented, not assessed

VERIFIED IS RESERVED FOR WHAT WAS OBSERVED. No items are verified as this is a first build without observation.

## WHAT THE PRESENTER OFFERS

### Groups
- **View as**: Seller, Buyer, Partner, Approver
- **Product type**: Simple (node), Guided journey (rack)

### Simulations
- **Price expired**: the price hold has expired while the seller is working — the commit control becomes a refresh, and the expired price is still visible, marked expired, with the new price beside it once refreshed
- **Validation failure**: the validation service timed out after a change — the outcome is unknown, the validation mark has left, and retrying does not create a duplicate
- **Auto-change**: the engine auto-changed a dependent option after a selection — the changed line highlights, the explanation appears beside it, and the previous selection is recoverable
- **Stale configuration**: a saved configuration opened days later — prices may have moved, availability may have changed, and every volatile value shows its as-of date with anything that changed flagged
- **Deal-context pricing**: the pricing engine has returned deal-context pricing for this customer — the price shown reflects opportunity, volume and segment, not the list price
- **Price freshness warning**: a component price has crossed the freshness threshold — the stability indicator has changed and the system recommends refreshing before commit

### People
- **Seller**: Nneka Okonkwo (inside sales, ISG servers), Tomás Herrera (channel account manager)
- **Buyer**: Lars Engström (IT procurement specialist), Aisha Qureshi (finance approver)
- **Partner**: Tomás Herrera (partner view)
- **Approver**: Priya Menon (deal desk analyst)

### Access Conditions
- **Reduced motion**: Disables all transitions and animations
- **More contrast**: Increases text contrast and border visibility

### Scene
Three people on one configuration — a seller builds it, a buyer reviews it, an approver checks the numbers.

**Beats**:
1. The seller builds: Nneka selects a memory option and the system explains why it fits this workload; she renames the product "database server" and the name persists in the configuration header
2. The buyer checks: Lars opens the same configuration and sees the same facts, with the same as-of date and the same product name, and every price carries its freshness
3. The approver catches up: Priya opens the quote hours later and sees what changed since she last looked, with nothing stale unmarked and every price showing when it was set and what moved

## THE PEOPLE

### Nneka Okonkwo · inside sales, ISG servers
**Grounding**: Medium enterprise account, Lagos; under quota pressure with quarter closing; configures 6–8 servers a week; single-monitor laptop, DSA; has auto-validation turned off (F-39)
**Moment to feel understood**: When the system shows her why one 16GB RDIMM fits this workload and the other does not, without her having to leave the configurator to check a spec sheet

### Tomás Herrera · channel account manager
**Grounding**: Mid-tier VAR partner, Mexico City; manages 30+ partners; uses tied SKUs daily for routing (F-37); on a call while configuring; laptop, DSC
**Moment to feel understood**: When the system explains an auto-change in the partner's language, and Tomás does not have to re-explain it

### Priya Menon · deal desk analyst
**Grounding**: Enterprise, Bengaluru; reviews quotes for margin and compliance; quarter closes Friday; desktop with two monitors, DSA beside Salesforce
**Moment to feel understood**: When she opens the same configuration the seller built and every number — price, availability, lead time — is the same, with the same as-of date

### Lars Engström · IT procurement specialist
**Grounding**: Replacing eight rack servers before a lease ends in 90 days; 200-person manufacturing firm, Göteborg; has a detailed RFP but no Dell product expertise; laptop
**Moment to feel understood**: When he arrives with specs and goes straight to direct entry, and the system checks and explains rather than asking him to restate his need

### Aisha Qureshi · finance approver
**Grounding**: Signs off on infrastructure purchases over $250K; reviews on a tablet between meetings; Dubai
**Moment to feel understood**: When the quote she opens shows the same facts the procurement team sent her, with nothing stale

## SUBSTRATE

For each thing the experience does, what must exist beneath it to be real:

### Data
- **BOM rules with option metadata**: Must carry distinction data (spec, compatibility, workload fit) for every option
- **Pricing engine with deal-context API**: Must surface opportunity-specific, volume-tiered, segment-aware pricing at configuration time
- **Availability and lead-time data**: Must provide component-level ATP and lead times from AMDV or equivalent
- **Product identity persistence**: Must carry seller-assigned product names from configurator through quote to customer-facing exports
- **Group identity data**: Must track which products belong to which customer groups across the configuration experience
- **Configuration hierarchy state**: Must expose hierarchy and completeness state for complex configurations (node, chassis, switch, rack)
- **Validation engine with explanation data**: Must provide not just pass/fail but what is wrong and what to do
- **Auto-change logging**: Must log the reason for every auto-change and the previous selection

### Events
- **Configuration change events**: Must emit events when options change, quantities update, or the configuration is committed
- **Validation request events**: Must emit validation requests and receive responses with detailed error information
- **Price update events**: Must emit events when prices change, including freshness metadata
- **Auto-change events**: Must emit events when the engine auto-changes dependent options
- **Presence events**: Must emit events when other parties join, leave, or make changes to the shared configuration

### Integration
- **Live Optics integration**: Must retrieve sizing data for the customer's estate to propose starting configurations
- **AMDV integration**: Must surface availability and lead-time data programmatically inside the configuration tool
- **Pricing engine integration**: Must call Smart Price / corridor API at configuration time for deal-context pricing
- **PunchOut / API integration**: Must support agentic callers from buyer procurement systems
- **Salesforce integration**: Must sync configuration data with CRM for deal tracking

### Access model
- **Role-based permissions**: Must distinguish seller, buyer, partner, and approver access levels
- **Buyer identity**: Must grant buyer access to configuration tools where product decision permits
- **Partner margin structure**: Must show partner-specific pricing and margin information
- **Approval chain visibility**: Must show who has approved and who remains in the approval chain

### Sync between parties and surfaces
- **Shared state sync**: Must synchronize configuration state across all parties viewing the same deal
- **Conflict resolution**: Must detect and resolve conflicts when two parties edit simultaneously
- **Change history**: Must track and show what changed since the last view for catch-up scenarios
- **Real-time presence**: Must show who else is viewing the configuration and what they are doing

## EXTENSIONS

The following components extend the Dell design system (not attached to this prompt):

- **BOM line component**: EXTENDS table row to carry origin badge, validation badge, price freshness indicator, and commitment level at table density (GSF-01, GSF-05, GSF-06, GSF-11)
- **Configuration hierarchy indicator**: EXTENDS navigation to show completeness across 3–4 nesting levels (GSF-07, F-19)
- **Auto-change explanation component**: EXTENDS inline display to appear beside changed line and collapse to a marker (GSF-05)
- **Validation-error component**: EXTENDS inline display to sit beside its cause and carry a resolution path (GSF-06)
- **Price-freshness indicator**: EXTENDS price display to carry as-of, stability and contingency at table density (GSF-11, F-30)
- **Group-identity indicator**: EXTENDS configure-products page to show which group a product belongs to (F-38)
- **Option distinction display**: EXTENDS option card to show inline distinction data explaining why options differ (GSF-01)
- **VA panel treatment**: EXTENDS conversational surface with three-stop ramp magenta (#C41F67) to violet (#561FC4) to brand blue (#0063B8), gradient-bordered suggestion buttons, pill composer with gradient send, leading-edge radius (32px 0 0 32px), and cool near-white radial ground (KIT 11P)

Each extension is marked in the code with an EXTENDS comment where applicable.
