service copilot {
  action ask(prompt : String) returns {
    answer  : String;
    status  : String;
    preview : LargeString;
  };

  action confirmCreate(preview : LargeString) returns {
    answer     : String;
    salesOrder : String;
  };
}