[**@specify-bdd/quick-ref**](../README.md)

***

[@specify-bdd/quick-ref](../globals.md) / QuickRef

# Class: QuickRef

Defined in: [QuickRef.ts:15](https://github.com/specify-bdd/specify-core/blob/8dab8dce2fe8449d460ed2821db3ca1b0b53a346/modules/@specify-bdd/quick-ref/src/lib/QuickRef.ts#L15)

## Constructors

### Constructor

> **new QuickRef**(...`refs`): `QuickRef`

Defined in: [QuickRef.ts:26](https://github.com/specify-bdd/specify-core/blob/8dab8dce2fe8449d460ed2821db3ca1b0b53a346/modules/@specify-bdd/quick-ref/src/lib/QuickRef.ts#L26)

Initialize the reference object hierarchy with one or more JSON objects.

#### Parameters

##### refs

...`JsonObject`[]

One or more reference objects to combine and cache

#### Returns

`QuickRef`

## Accessors

### all

#### Get Signature

> **get** **all**(): `JsonObject`

Defined in: [QuickRef.ts:34](https://github.com/specify-bdd/specify-core/blob/8dab8dce2fe8449d460ed2821db3ca1b0b53a346/modules/@specify-bdd/quick-ref/src/lib/QuickRef.ts#L34)

A read-only accessor for all the references stored in this QuickRef
instance.

##### Returns

`JsonObject`

## Methods

### add()

> **add**(...`refs`): `QuickRef`

Defined in: [QuickRef.ts:52](https://github.com/specify-bdd/specify-core/blob/8dab8dce2fe8449d460ed2821db3ca1b0b53a346/modules/@specify-bdd/quick-ref/src/lib/QuickRef.ts#L52)

Add one or more new JSON objects to the unified reference object
hierarchy.

#### Parameters

##### refs

...`JsonObject`[]

One or more reference objects to combine and cache

#### Returns

`QuickRef`

This instance

#### Remarks

When multiple arrays are assigned to the same address, the arrays are
not concatenated, but instead overwrite.  An alternative implementation
that concatenates is commented out and should remain here until we're
certain that we know how we want this to behave.

***

### lookupByAddress()

> **lookupByAddress**(`address?`): `JsonValue`

Defined in: [QuickRef.ts:88](https://github.com/specify-bdd/specify-core/blob/8dab8dce2fe8449d460ed2821db3ca1b0b53a346/modules/@specify-bdd/quick-ref/src/lib/QuickRef.ts#L88)

Look up a reference by its dot notation address.  If no address is
provided, the entire reference store will be returned.

#### Parameters

##### address?

`string`

The address to look up. For example, ("foo.bar.baz")
                 will retrieve the value of this.#all.foo.bar.baz.

#### Returns

`JsonValue`

The value found at the given address

***

### lookupByKeys()

> **lookupByKeys**(...`segments`): `JsonValue`

Defined in: [QuickRef.ts:107](https://github.com/specify-bdd/specify-core/blob/8dab8dce2fe8449d460ed2821db3ca1b0b53a346/modules/@specify-bdd/quick-ref/src/lib/QuickRef.ts#L107)

Look up a reference by its keys.  Params drill down through the
reference object hierarchy in the key sequence provided.  If no keys are
provided, the entire reference store will be returned.

#### Parameters

##### segments

...`string`[]

The keys to look up. For example, ("foo", "bar", "baz")
                  will retrieve the value of this.#all.foo.bar.baz.

#### Returns

`JsonValue`

The value found at given key(s)

#### Throws

Error
If the provided keys do not exist in the reference object hierarchy.

***

### parse()

> **parse**(`input`): `string`

Defined in: [QuickRef.ts:142](https://github.com/specify-bdd/specify-core/blob/8dab8dce2fe8449d460ed2821db3ca1b0b53a346/modules/@specify-bdd/quick-ref/src/lib/QuickRef.ts#L142)

Parse a string which may contain reference notation and replace all ref
addresses found with their corresponding values.

#### Parameters

##### input

`string`

The input string to parse

#### Returns

`string`

The parsed input string

***

### setRefByAddress()

> **setRefByAddress**(`address`, `value`): `void`

Defined in: [QuickRef.ts:168](https://github.com/specify-bdd/specify-core/blob/8dab8dce2fe8449d460ed2821db3ca1b0b53a346/modules/@specify-bdd/quick-ref/src/lib/QuickRef.ts#L168)

Set a reference value by its dot notation address. If the address
already exists, it will be overwritten.

#### Parameters

##### address

`string`

The address to look up. For example, ("foo.bar.baz")
                 will retrieve the value of this.#all.foo.bar.baz.

##### value

`JsonValue`

The value to set at the given address.

#### Returns

`void`
