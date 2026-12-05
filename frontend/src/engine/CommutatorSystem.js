// Parchment-Seal Commutator interaction controller:
// handles brush selection, deterministic rotation flips, linked commutators, and multi-ring seals.

export class CommutatorSystem {
  constructor() {
    this.selectedId = null;
  }

  reset() {
    this.selectedId = null;
  }

  selectContact(contact) {
    this.selectedId = contact ? contact.id : null;
  }

  getSelected(contacts) {
    if (!this.selectedId) return null;
    return contacts.find((c) => c.id === this.selectedId) || null;
  }

  /**
   * Attempts to flip a brush contact clockwise.
   * Returns { flipped: boolean, reason?: string, linkedIds: string[] }.
   */
  flipContact(contact, allContacts, rotors = []) {
    if (!contact) {
      return { flipped: false, reason: "Select a brush contact first", linkedIds: [] };
    }
    if (contact.locked) {
      return { flipped: false, reason: "This seal contact is mechanically locked", linkedIds: [] };
    }
    if (contact.contaminated) {
      return {
        flipped: false,
        reason: "Contaminated by marginalia ink — purify first",
        linkedIds: [],
      };
    }

    contact.flip();
    const linkedIds = [contact.id];

    // Linked commutator support (introduced in Level 3+): flipping one rotates its twin
    if (contact.linkedContactId) {
      const twin = allContacts.find((c) => c.id === contact.linkedContactId);
      if (twin && !twin.locked && !twin.contaminated) {
        twin.flip();
        linkedIds.push(twin.id);
      }
    }

    // Multi-ring commutator support (Level 5): rotating a ring contact steps its ring group
    if (contact.ringGroup) {
      for (const peer of allContacts) {
        if (peer.id !== contact.id && peer.ringGroup === contact.ringGroup && !peer.contaminated) {
          peer.flip();
          linkedIds.push(peer.id);
        }
      }
    }

    // Optional mechanical gear coupling
    for (const rotor of rotors) {
      if (rotor.pulseOnFlip) {
        rotor.kick(0.35);
      }
    }

    return { flipped: true, linkedIds };
  }
}
