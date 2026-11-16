# harblet

The Harblet CLI: manage and deploy the services of your [Harblet](https://harblet.com) from the terminal and CI.

## Installation

```sh
npm install --global harblet
```

It requires Node.js 22 or later.

## Usage

```sh
harblet login --url https://harblet.example.com   # approve a one-time code in the browser
harblet whoami
harblet project list
harblet service list --project blog
harblet service get --project blog --service web
harblet service deploy --project blog --service web   # follows the logs, exits 1 if the deployment fails
harblet logout
harblet --help                                     # every command, and <command> --help for its options
```

`login` keeps the address of your Harblet in `config.json` and the token in your system's keychain, or in `config.json` where no keychain is available.

## Development

```sh
npm install
npm run verify
node dist/index.js --help
```

## License

[MIT](LICENSE)
