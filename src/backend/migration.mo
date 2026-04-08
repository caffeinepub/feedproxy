module {
  // Old stable state from previous version (had `owner : Principal`)
  type OldActor = {
    owner : Principal;
  };

  // New stable state has no `owner` field — drop it intentionally
  type NewActor = {};

  public func run(_old : OldActor) : NewActor {
    {};
  };
};
