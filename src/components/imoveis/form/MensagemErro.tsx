type MensagemErroProps = {
    mensagem?: string;
  };
  
  export default function MensagemErro({
    mensagem,
  }: MensagemErroProps) {
    if (!mensagem) {
      return null;
    }
  
    return (
      <p className="mt-1 text-sm text-red-600">
        {mensagem}
      </p>
    );
  }