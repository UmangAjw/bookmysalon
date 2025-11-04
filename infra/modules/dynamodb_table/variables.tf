variable "table_name" {
  type        = string
  description = "DynamoDB table name"
}

variable "hash_key" {
  type        = string
  description = "Primary key for the table"
}

variable "range_key" {
  type        = string
  description = "Primary key for the table"
  default = null
}

variable "attributes" {
  type = list(object({
    name = string
    type = string
  }))
  description = "List of attribute definitions"
}

variable "tags" {
  type    = map(string)
  default = {}
  description = "Tags for the table"
}

variable "global_secondary_indexes" {
  type = list(object({
    name            = string
    hash_key        = string
    range_key       = string
    projection_type = string
  }))
  default = []
}
